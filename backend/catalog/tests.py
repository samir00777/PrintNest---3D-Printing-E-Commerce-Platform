"""Tests for the catalog API."""

from decimal import Decimal

from config.test_utils import ApiTestCase, client_for, make_user

from .models import Product

LIST = "/api/catalog/products/"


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
