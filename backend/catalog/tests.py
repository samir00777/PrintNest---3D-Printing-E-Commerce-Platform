"""Tests for the catalog API."""

import shutil
import tempfile
from decimal import Decimal
from pathlib import Path

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings

from config.test_utils import ApiTestCase, client_for, make_user

from .models import Category, Product

LIST = "/api/catalog/products/"
CATEGORIES = "/api/catalog/categories/"
WISHLIST = "/api/catalog/wishlist/"
TEST_MEDIA = tempfile.mkdtemp(prefix="printnest-test-media-")
# The first bytes of real image files (enough for the type check).
PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"\x00" * 40
JPEG_BYTES = b"\xff\xd8\xff\xe0" + b"\x00" * 40


def detail(product):
    """URL of one product."""
    return f"{LIST}{product.pk}/"


class ProductApiTests(ApiTestCase):
    """Who can see and change products."""

    def setUp(self):
        """Two shown products, one hidden, plus a customer and a staff member."""
        super().setUp()
        self.vase = Product.objects.create(name="Spiral vase", sku="PN-001", material="PETG", price="899", stock=8)
        self.clip = Product.objects.create(name="Cable clip", sku="PN-002", material="TPU", price="149", stock=0)
        self.hidden = Product.objects.create(name="Old model", sku="PN-003", price="10", is_active=False)
        self.customer = client_for(make_user("ana@example.com"))
        self.staff = client_for(make_user("boss@example.com", staff=True))

    def new_product(self, **changes):
        """A valid body for a new product."""
        body = {"name": "Benchy boat", "sku": "pn-004", "material": "PLA", "price": "299.00", "stock": 5}
        body.update(changes)
        return body

    def test_anyone_sees_only_shown_products(self):
        """Visitors get active products only, sorted by name."""
        response = self.client.get(LIST)
        self.assertEqual(response.status_code, 200)
        self.assertEqual([p["sku"] for p in response.data], ["PN-002", "PN-001"])

    def test_product_json_has_labels_and_stock_flag(self):
        """Extra read-only fields help the frontend show the product."""
        data = self.client.get(detail(self.clip)).data
        self.assertEqual(data["material_label"], "TPU (flexible)")
        self.assertFalse(data["in_stock"])
        self.assertEqual(data["price"], "149.00")

    def test_hidden_product_is_404_for_customers_but_visible_to_staff(self):
        """A switched-off product can't be opened by customers."""
        self.assertEqual(self.customer.get(detail(self.hidden)).status_code, 404)
        self.assertEqual(self.staff.get(detail(self.hidden)).status_code, 200)
        self.assertEqual(len(self.staff.get(LIST).data), 3)

    def test_search_and_material_filters(self):
        """?search= and ?material= narrow the list."""
        self.assertEqual([p["sku"] for p in self.client.get(LIST, {"search": "vase"}).data], ["PN-001"])
        self.assertEqual([p["sku"] for p in self.client.get(LIST, {"material": "tpu"}).data], ["PN-002"])
        self.assertEqual(len(self.client.get(LIST, {"material": "GOLD"}).data), 2)

    def test_visitor_and_customer_cannot_change_products(self):
        """Create, edit and delete need staff: 401 without login, 403 for customers."""
        self.assertEqual(self.client.post(LIST, self.new_product(), format="json").status_code, 401)
        self.assertEqual(self.customer.post(LIST, self.new_product(), format="json").status_code, 403)
        self.assertEqual(self.customer.patch(detail(self.vase), {"price": "1"}, format="json").status_code, 403)
        self.assertEqual(self.customer.delete(detail(self.vase)).status_code, 403)
        self.assertEqual(Product.objects.count(), 3)

    def test_staff_can_create_edit_and_delete(self):
        """The full staff flow works, and the SKU is stored upper case."""
        created = self.staff.post(LIST, self.new_product(), format="json")
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["sku"], "PN-004")

        product = Product.objects.get(sku="PN-004")
        edited = self.staff.patch(detail(product), {"price": "349.50", "stock": 0}, format="json")
        self.assertEqual(edited.status_code, 200)
        product.refresh_from_db()
        self.assertEqual(product.price, Decimal("349.50"))

        self.assertEqual(self.staff.delete(detail(product)).status_code, 204)
        self.assertFalse(Product.objects.filter(sku="PN-004").exists())

    def test_bad_values_are_refused(self):
        """Negative price or stock, duplicate SKU, unknown material and blank name."""
        cases = [
            ({"price": "-1"}, "price"),
            ({"stock": -3}, "stock"),
            ({"sku": "pn-001"}, "sku"),
            ({"material": "GOLD"}, "material"),
            ({"name": "   "}, "name"),
        ]
        for changes, field in cases:
            with self.subTest(field=field):
                response = self.staff.post(LIST, self.new_product(**changes), format="json")
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)

    def test_editing_keeps_own_sku(self):
        """Saving a product with its own SKU is not a duplicate."""
        response = self.staff.patch(detail(self.vase), {"sku": "PN-001", "stock": 9}, format="json")
        self.assertEqual(response.status_code, 200)


class CategoryAndShopFilterTests(ApiTestCase):
    """Categories, sorting and the extra shop filters."""

    def setUp(self):
        """Two categories with products (one sold out, one featured, one hidden)."""
        super().setUp()
        # Positions on purpose NOT in alphabetical order (toys first).
        self.stands = Category.objects.create(name="Laptop stands", slug="laptop-stands", icon="laptop", position=2)
        self.toys = Category.objects.create(name="Toys", slug="toys", icon="puzzle", position=1)
        Product.objects.create(name="Stand", sku="S-1", price="900", stock=3, category=self.stands, is_featured=True)
        Product.objects.create(name="Dragon", sku="T-1", price="500", stock=0, category=self.toys)
        Product.objects.create(name="Boat", sku="T-2", price="100", stock=9, category=self.toys)
        Product.objects.create(name="Old toy", sku="T-3", price="50", stock=9, category=self.toys, is_active=False)
        self.staff = client_for(make_user("boss@example.com", staff=True))

    def names(self, query=""):
        """Product names the shop returns for a query string."""
        return [p["name"] for p in self.client.get(f"{LIST}{query}").data]

    def test_categories_are_public_and_count_shown_products(self):
        """Hidden products are not counted; the list is in position order."""
        data = self.client.get(CATEGORIES).data
        self.assertEqual([(c["slug"], c["product_count"]) for c in data], [("toys", 2), ("laptop-stands", 1)])

    def test_category_cover_photo_comes_from_a_shown_product(self):
        """A shop product's photo (featured first, then by name); hidden products never; else None."""
        Product.objects.filter(sku="T-3").update(image="products/hidden.jpg")  # hidden: never the cover
        Product.objects.filter(sku="T-1").update(image="products/dragon.jpg")
        Product.objects.filter(sku="T-2").update(image="products/boat.jpg")
        covers = {c["slug"]: c["cover_image"] for c in self.client.get(CATEGORIES).data}
        self.assertTrue(covers["toys"].endswith("/media/products/boat.jpg"), covers["toys"])
        self.assertIsNone(covers["laptop-stands"])
        # A featured product with a photo wins.
        Product.objects.filter(sku="T-1").update(is_featured=True)
        toys = self.client.get(CATEGORIES).data[0]
        self.assertTrue(toys["cover_image"].endswith("/media/products/dragon.jpg"))

    def test_only_staff_can_change_categories(self):
        """Visitors get 401; staff can add one."""
        body = {"name": "Planters", "slug": "planters", "icon": "flower1"}
        self.assertEqual(self.client.post(CATEGORIES, body, format="json").status_code, 401)
        self.assertEqual(self.staff.post(CATEGORIES, body, format="json").status_code, 201)
        bad_icon = {"name": "Bad", "slug": "bad", "icon": 'x" onmouseover="alert(1)'}
        self.assertIn("icon", self.staff.post(CATEGORIES, bad_icon, format="json").data)

    def test_filters_and_sorting(self):
        """category, in_stock, featured and sort work together."""
        self.assertEqual(self.names("?category=toys"), ["Boat", "Dragon"])
        self.assertEqual(self.names("?category=toys&in_stock=1"), ["Boat"])
        self.assertEqual(self.names("?in_stock=0"), ["Dragon"])
        self.assertEqual(self.names("?featured=1"), ["Stand"])
        self.assertEqual(self.names("?sort=price"), ["Boat", "Dragon", "Stand"])
        self.assertEqual(self.names("?sort=-price"), ["Stand", "Dragon", "Boat"])
        self.assertEqual(self.names("?sort=nonsense"), ["Boat", "Dragon", "Stand"])
        self.assertEqual(self.names("?search=laptop"), ["Stand"])  # matches the category name

    def test_product_json_has_category_and_wishlist_flag(self):
        """Category name/slug/icon for the card; in_wishlist False for visitors."""
        stand = self.client.get(f"{LIST}?category=laptop-stands").data[0]
        self.assertEqual(stand["category_name"], "Laptop stands")
        self.assertEqual(stand["category_icon"], "laptop")
        self.assertIs(stand["in_wishlist"], False)
        self.assertIsNone(stand["image"])

    def test_deleting_a_category_keeps_its_products(self):
        """Products become uncategorised instead of disappearing."""
        self.toys.delete()
        self.assertEqual(Product.objects.filter(category__isnull=True).count(), 3)


@override_settings(MEDIA_ROOT=TEST_MEDIA)
class ProductImageTests(ApiTestCase):
    """Staff upload product photos; Django checks they are real images."""

    def setUp(self):
        """One product, a customer and staff."""
        super().setUp()
        self.product = Product.objects.create(name="Vase", sku="V-1", price="10", stock=1)
        self.url = f"{detail(self.product)}image/"
        self.staff = client_for(make_user("boss@example.com", staff=True))
        self.customer = client_for(make_user("ana@example.com"))

    def tearDown(self):
        """Remove the files the tests uploaded."""
        shutil.rmtree(TEST_MEDIA, ignore_errors=True)

    def upload(self, client, name, content):
        """POST a file as multipart form data."""
        return client.post(self.url, {"image": SimpleUploadedFile(name, content)}, format="multipart")

    def test_staff_can_upload_replace_and_remove_a_photo(self):
        """The file gets a random name; replacing or removing deletes the old file."""
        first = self.upload(self.staff, "My Photo.PNG", PNG_BYTES)
        self.assertEqual(first.status_code, 200)
        self.assertRegex(first.data["image"], r"/media/products/[0-9a-f]{32}\.png$")
        old_path = Path(TEST_MEDIA) / Product.objects.get().image.name
        self.assertTrue(old_path.exists())

        self.assertEqual(self.upload(self.staff, "b.jpg", JPEG_BYTES).status_code, 200)
        self.assertFalse(old_path.exists())

        self.assertEqual(self.staff.delete(self.url).status_code, 204)
        self.assertEqual(Product.objects.get().image.name, "")

    def test_fake_or_large_files_are_refused(self):
        """A renamed text file, a wrong extension and a too-big file get 400."""
        self.assertEqual(self.upload(self.staff, "virus.png", b"not really a png").status_code, 400)
        self.assertEqual(self.upload(self.staff, "photo.gif", PNG_BYTES).status_code, 400)
        big = PNG_BYTES + b"0" * (2 * 1024 * 1024)
        response = self.upload(self.staff, "big.png", big)
        self.assertEqual(response.status_code, 400)
        self.assertIn("2 MB", str(response.data))

    def test_customers_cannot_upload(self):
        """Only staff change photos."""
        self.assertEqual(self.upload(self.customer, "a.png", PNG_BYTES).status_code, 403)


class WishlistTests(ApiTestCase):
    """Customers save products for later."""

    def setUp(self):
        """Two products, one hidden, and two customers."""
        super().setUp()
        self.dragon = Product.objects.create(name="Dragon", sku="T-1", price="500", stock=0)
        self.hidden = Product.objects.create(name="Old", sku="T-2", price="5", is_active=False)
        self.ana = client_for(make_user("ana@example.com"))
        self.ravi = client_for(make_user("ravi@example.com"))

    def test_needs_login(self):
        """Visitors get 401."""
        self.assertEqual(self.client.get(WISHLIST).status_code, 401)
        self.assertEqual(self.client.post(WISHLIST, {"product": self.dragon.pk}, format="json").status_code, 401)

    def test_add_list_flag_and_remove(self):
        """Adding twice keeps one; the shop marks it; removing works; others don't see it."""
        self.assertEqual(self.ana.post(WISHLIST, {"product": self.dragon.pk}, format="json").status_code, 201)
        again = self.ana.post(WISHLIST, {"product": self.dragon.pk}, format="json")
        self.assertEqual((again.status_code, again.data["count"]), (200, 1))

        saved = self.ana.get(WISHLIST).data
        self.assertEqual([item["product"]["name"] for item in saved], ["Dragon"])
        self.assertIs(saved[0]["product"]["in_wishlist"], True)
        self.assertIs(self.ana.get(detail(self.dragon)).data["in_wishlist"], True)
        self.assertIs(self.ravi.get(detail(self.dragon)).data["in_wishlist"], False)
        self.assertEqual(self.ravi.get(WISHLIST).data, [])

        self.assertEqual(self.ana.delete(f"{WISHLIST}{self.dragon.pk}/").status_code, 204)
        self.assertEqual(self.ana.get(WISHLIST).data, [])
        self.assertEqual(self.ana.delete(f"{WISHLIST}{self.dragon.pk}/").status_code, 204)

    def test_hidden_or_unknown_products_cannot_be_added(self):
        """Only products shown in the shop can be saved."""
        self.assertEqual(self.ana.post(WISHLIST, {"product": self.hidden.pk}, format="json").status_code, 400)
        self.assertEqual(self.ana.post(WISHLIST, {"product": 9999}, format="json").status_code, 400)

    def test_hidden_later_disappears_from_the_list(self):
        """If staff hide a saved product, the wishlist stops showing it."""
        self.ana.post(WISHLIST, {"product": self.dragon.pk}, format="json")
        Product.objects.filter(pk=self.dragon.pk).update(is_active=False)
        self.assertEqual(self.ana.get(WISHLIST).data, [])


REVIEWS = "/api/catalog/reviews/"


def deliver(user, product, status="delivered"):
    """Give the user an order with this product in the given status."""
    from orders.models import Order, OrderItem

    order = Order.objects.create(
        user=user, status=status, full_name="Ana K", email=user.email, phone="9876543210",
        address="1 MG Road", city="Pune", postcode="411001", total=product.price,
    )
    OrderItem.objects.create(order=order, product=product, product_name=product.name, sku=product.sku,
                             unit_price=product.price, quantity=1)
    return order


class ReviewTests(ApiTestCase):
    """Customers review products they received; staff can hide reviews."""

    def setUp(self):
        """A product, a customer who received it, one who did not, and staff."""
        super().setUp()
        self.vase = Product.objects.create(name="Vase", sku="V-1", price="10", stock=5)
        self.ana = make_user("ana@example.com", first_name="Ana", last_name="Kumar")
        self.raj = make_user("raj@example.com", first_name="Raj")
        deliver(self.ana, self.vase)
        self.ana_client = client_for(self.ana)
        self.raj_client = client_for(self.raj)
        self.staff = client_for(make_user("boss@example.com", staff=True))

    def write(self, client, rating=5, **extra):
        """POST a review of the vase."""
        return client.post(REVIEWS, {"product": self.vase.pk, "rating": rating, "title": " Great ", "text": "Lovely.", **extra}, format="json")

    def test_only_after_delivery_and_only_once(self):
        """Raj never got it (400), an undelivered order doesn't count, Ana can review once."""
        self.assertEqual(self.write(self.raj_client).status_code, 400)
        deliver(self.raj, self.vase, status="shipped")
        self.assertEqual(self.write(self.raj_client).status_code, 400)
        self.assertEqual(self.client.post(REVIEWS, {}, format="json").status_code, 401)

        self.assertEqual(self.ana_client.get(f"{REVIEWS}to-write/").data[0]["id"], self.vase.pk)
        first = self.write(self.ana_client)
        self.assertEqual(first.status_code, 201)
        self.assertEqual(first.data["title"], "Great")
        self.assertEqual(first.data["author"], "Ana K.")
        self.assertEqual(self.write(self.ana_client, rating=1).status_code, 400)
        self.assertEqual(self.ana_client.get(f"{REVIEWS}to-write/").data, [])

    def test_rating_must_be_1_to_5(self):
        """0 and 6 stars are refused."""
        self.assertIn("rating", self.write(self.ana_client, rating=0).data)
        self.assertIn("rating", self.write(self.ana_client, rating=6).data)

    def test_product_shows_rating_and_public_reviews(self):
        """The product gets an average and count; anyone can read the reviews, never the email."""
        self.write(self.ana_client, rating=4)
        product = self.client.get(detail(self.vase)).data
        self.assertEqual((product["rating_average"], product["review_count"]), (4.0, 1))
        data = self.client.get(f"{detail(self.vase)}reviews/").data
        self.assertEqual([r["author"] for r in data["reviews"]], ["Ana K."])
        self.assertNotIn("ana@example.com", str(data))
        self.assertIs(data["can_review"], False)
        self.assertEqual((data["rating_average"], data["review_count"]), (4.0, 1))

    def test_author_edits_staff_hides(self):
        """Ana edits her words; staff can only hide it; a hidden review leaves the shop and the average."""
        review_id = self.write(self.ana_client, rating=5).data["id"]
        edited = self.ana_client.patch(f"{REVIEWS}{review_id}/", {"rating": 3, "text": "OK"}, format="json")
        self.assertEqual((edited.data["rating"], edited.data["text"]), (3, "OK"))
        # Raj can't see or change Ana's review.
        self.assertEqual(self.raj_client.patch(f"{REVIEWS}{review_id}/", {"rating": 1}, format="json").status_code, 404)
        # Staff hide it; their "text" change is ignored.
        self.staff.patch(f"{REVIEWS}{review_id}/", {"is_visible": False, "text": "changed by staff"}, format="json")
        self.assertEqual(self.staff.get(f"{REVIEWS}?visible=0").data[0]["text"], "OK")
        self.assertEqual(self.client.get(f"{detail(self.vase)}reviews/").data["reviews"], [])
        self.assertIsNone(self.client.get(detail(self.vase)).data["rating_average"])
        # Ana can't un-hide it herself, but can delete it.
        self.ana_client.patch(f"{REVIEWS}{review_id}/", {"is_visible": True}, format="json")
        self.assertEqual(self.staff.get(f"{REVIEWS}?visible=0").data[0]["id"], review_id)
        self.assertEqual(self.ana_client.delete(f"{REVIEWS}{review_id}/").status_code, 204)
