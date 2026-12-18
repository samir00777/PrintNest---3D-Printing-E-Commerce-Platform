"""Tests for the content API: store settings and FAQ."""

import shutil
from io import StringIO
import tempfile

from django.test import override_settings

from config.test_utils import ApiTestCase, client_for, make_user

from .models import Faq, Page, StoreSettings

SETTINGS = "/api/content/settings/"
FAQS = "/api/content/faqs/"


class StoreSettingsTests(ApiTestCase):
    """GET / PATCH /api/content/settings/."""

    def setUp(self):
        """A customer and a staff member."""
        super().setUp()
        self.customer = client_for(make_user("ana@example.com"))
        self.staff = client_for(make_user("boss@example.com", staff=True))

    def test_anyone_can_read_defaults(self):
        """The first read creates the row with default values."""
        response = self.client.get(SETTINGS)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["store_name"], "PrintNest")

    def test_staff_saves_settings_in_the_database(self):
        """A staff PATCH is really stored."""
        body = {"store_name": "  PrintNest Pune ", "support_email": "help@example.com", "about": "Hi"}
        response = self.staff.patch(SETTINGS, body, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(StoreSettings.load().store_name, "PrintNest Pune")
        self.assertEqual(self.client.get(SETTINGS).data["support_email"], "help@example.com")

    def test_customer_and_visitor_cannot_change_settings(self):
        """401 without login, 403 for customers."""
        self.assertEqual(self.client.patch(SETTINGS, {"about": "x"}, format="json").status_code, 401)
        self.assertEqual(self.customer.patch(SETTINGS, {"about": "x"}, format="json").status_code, 403)

    def test_bad_values_are_refused(self):
        """Short name and wrong email are 400 with the field named."""
        response = self.staff.patch(SETTINGS, {"store_name": "ab", "support_email": "nope"}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("store_name", response.data)
        self.assertIn("support_email", response.data)

    def test_there_is_only_one_settings_row(self):
        """Saving a new object still writes row 1."""
        StoreSettings.load()
        StoreSettings(store_name="Second").save()
        self.assertEqual(StoreSettings.objects.count(), 1)
        self.assertEqual(StoreSettings.load().store_name, "Second")


class FaqTests(ApiTestCase):
    """/api/content/faqs/."""

    def setUp(self):
        """Two published entries (out of order) and one draft."""
        super().setUp()
        Faq.objects.create(question="Second?", answer="B", position=2)
        Faq.objects.create(question="First?", answer="A", position=1)
        self.draft = Faq.objects.create(question="Draft?", answer="C", is_published=False)
        self.staff = client_for(make_user("boss@example.com", staff=True))

    def test_visitors_see_published_entries_in_order(self):
        """Drafts are hidden; the position decides the order."""
        response = self.client.get(FAQS)
        self.assertEqual([f["question"] for f in response.data], ["First?", "Second?"])
        self.assertEqual(self.client.get(f"{FAQS}{self.draft.pk}/").status_code, 404)

    def test_staff_see_drafts_and_can_manage_entries(self):
        """Staff get every entry and can add, edit and delete."""
        self.assertEqual(len(self.staff.get(FAQS).data), 3)
        created = self.staff.post(FAQS, {"question": "New?", "answer": "Yes", "position": 0}, format="json")
        self.assertEqual(created.status_code, 201)
        url = f"{FAQS}{created.data['id']}/"
        self.assertEqual(self.staff.patch(url, {"is_published": False}, format="json").status_code, 200)
        self.assertEqual(self.staff.delete(url).status_code, 204)

    def test_customers_cannot_change_entries(self):
        """Only staff may write."""
        customer = client_for(make_user("ana@example.com"))
        self.assertEqual(customer.post(FAQS, {"question": "Q?", "answer": "A"}, format="json").status_code, 403)
        self.assertEqual(self.client.delete(f"{FAQS}{self.draft.pk}/").status_code, 401)

    def test_question_and_answer_are_required(self):
        """Empty entries are refused."""
        response = self.staff.post(FAQS, {}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("question", response.data)
        self.assertIn("answer", response.data)


# seed_demo copies photos into MEDIA_ROOT: use a throw-away folder in tests.
SEED_MEDIA = tempfile.mkdtemp(prefix="printnest-seed-media-")


@override_settings(MEDIA_ROOT=SEED_MEDIA)
class SeedDemoTests(ApiTestCase):
    """python manage.py seed_demo."""

    @classmethod
    def tearDownClass(cls):
        """Delete the copied photos."""
        super().tearDownClass()
        shutil.rmtree(SEED_MEDIA, ignore_errors=True)

    def test_seed_adds_demo_data_once(self):
        """Running it twice doesn't make duplicates or touch edited data."""
        from io import StringIO

        from django.core.management import call_command

        from catalog.models import Product

        from catalog.models import Category

        call_command("seed_demo", stdout=StringIO())
        # The footer's contact email is filled in, but an email staff set is kept.
        self.assertEqual(StoreSettings.load().support_email, "help@printnest.example")
        StoreSettings.objects.update(support_email="shop@example.com")
        Product.objects.filter(sku="PN-TY-004").update(price="1.00")
        out = StringIO()
        call_command("seed_demo", stdout=out)
        self.assertIn("Added 0 categories, 0 products, 0 photos, 0 FAQ entries and 0 pages", out.getvalue())
        self.assertEqual(Category.objects.count(), 8)
        self.assertEqual(Product.objects.count(), 28)
        self.assertEqual(str(Product.objects.get(sku="PN-TY-004").price), "1.00")
        self.assertEqual(StoreSettings.load().support_email, "shop@example.com")
        # Every product is in a category, and the shop has sold-out and featured items.
        self.assertFalse(Product.objects.filter(category__isnull=True).exists())
        self.assertGreaterEqual(Product.objects.filter(stock=0).count(), 5)
        self.assertGreaterEqual(Product.objects.filter(is_featured=True).count(), 4)
        self.assertEqual(len(self.client.get(FAQS).data), 7)

    def test_seed_adds_photos_but_keeps_staff_photos(self):
        """Products get their demo photo; a photo staff uploaded is never replaced."""
        from io import StringIO
        from pathlib import Path

        from django.core.files.base import ContentFile
        from django.core.management import call_command

        from catalog.models import Product
        from content.management.commands.seed_demo import DEMO_PHOTOS

        demo_skus = sorted(path.stem for path in DEMO_PHOTOS.glob("*.jpg"))
        self.assertGreaterEqual(len(demo_skus), 1)
        # Staff already gave the first one their own photo.
        call_command("seed_demo", stdout=StringIO())
        staff_product = Product.objects.get(sku=demo_skus[0])
        staff_product.image.save("own.png", ContentFile(b"\x89PNG\r\n\x1a\nstaff"), save=True)

        out = StringIO()
        call_command("seed_demo", stdout=out)
        self.assertIn("0 photos", out.getvalue())
        with_photo = Product.objects.exclude(image="")
        self.assertEqual(sorted(with_photo.values_list("sku", flat=True)), demo_skus)
        staff_product.refresh_from_db()
        self.assertEqual(Path(staff_product.image.path).read_bytes(), b"\x89PNG\r\n\x1a\nstaff")
        # The demo photos are real JPEG files, small enough for the 2 MB upload rule.
        for path in DEMO_PHOTOS.glob("*.jpg"):
            self.assertEqual(path.read_bytes()[:3], b"\xff\xd8\xff", path.name)
            self.assertLess(path.stat().st_size, 2 * 1024 * 1024, path.name)


@override_settings(MEDIA_ROOT=SEED_MEDIA)
class PageTests(ApiTestCase):
    """Policy pages: visitors read published ones, only staff edit."""

    def setUp(self):
        """The starter pages, one of them hidden."""
        super().setUp()
        from django.core.management import call_command

        self.customer = client_for(make_user("ana@example.com"))
        self.staff = client_for(make_user("boss@example.com", staff=True))
        call_command("seed_demo", stdout=StringIO())
        Page.objects.filter(slug="terms").update(is_published=False)

    def test_visitors_get_links_and_published_pages(self):
        """The list is links only; a hidden page is a 404."""
        links = self.client.get("/api/content/pages/").data
        self.assertEqual([link["slug"] for link in links], ["shipping", "returns", "privacy"])
        self.assertNotIn("body", links[0])
        self.assertIn("Delivery is free", self.client.get("/api/content/pages/shipping/").data["body"])
        self.assertEqual(self.client.get("/api/content/pages/terms/").status_code, 404)

    def test_only_staff_edit(self):
        """Customers get 403; staff change the text; the link name stays."""
        body = {"title": "Delivery", "body": "## New\nText", "slug": "hacked"}
        self.assertEqual(self.customer.patch("/api/content/pages/shipping/", body, format="json").status_code, 403)
        done = self.staff.patch("/api/content/pages/shipping/", body, format="json")
        self.assertEqual((done.status_code, done.data["title"], done.data["slug"]), (200, "Delivery", "shipping"))
        self.assertEqual(self.staff.post("/api/content/pages/", body, format="json").status_code, 405)
        self.assertEqual(len(self.staff.get("/api/content/pages/").data), 4)

    def test_seed_keeps_edited_pages(self):
        """Running seed_demo again does not overwrite what staff wrote."""
        from django.core.management import call_command

        Page.objects.filter(slug="privacy").update(body="Our own text")
        call_command("seed_demo", stdout=StringIO())
        self.assertEqual(Page.objects.get(slug="privacy").body, "Our own text")
