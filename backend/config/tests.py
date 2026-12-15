"""Tests for project-wide settings and endpoints (CORS, health, dashboard)."""

from django.test import Client, TestCase, override_settings

from config.test_utils import ApiTestCase, client_for, make_user

ALLOWED = "http://localhost:5173"


@override_settings(CORS_ALLOWED_ORIGINS=[ALLOWED])
class CorsTests(TestCase):
    """The API must answer browser calls only from our own frontends."""

    def preflight(self, origin):
        """Send a browser-style CORS preflight request from `origin`."""
        return self.client.options(
            "/api/catalog/",
            HTTP_ORIGIN=origin,
            HTTP_ACCESS_CONTROL_REQUEST_METHOD="GET",
        )

    def test_allowed_origin_gets_cors_header(self):
        """A known frontend origin is echoed back in the CORS header."""
        response = self.preflight(ALLOWED)
        self.assertEqual(response.headers.get("Access-Control-Allow-Origin"), ALLOWED)

    def test_unknown_origin_gets_no_cors_header(self):
        """Any other site gets no CORS header, so the browser blocks it."""
        response = self.preflight("https://evil.example.com")
        self.assertNotIn("Access-Control-Allow-Origin", response.headers)


class HealthEndpointTests(TestCase):
    """GET /api/health is the frontends' "is the backend up?" check."""

    def test_get_returns_ok_json(self):
        """GET (no Origin, like curl) answers 200 with status and service name."""
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(), {"status": "ok", "service": "printnest-api", "cors_ok": True}
        )

    @override_settings(CORS_ALLOWED_ORIGINS=[ALLOWED])
    def test_allowed_frontend_origin(self):
        """Our frontend gets its own origin back and cors_ok = true."""
        response = self.client.get("/api/health", HTTP_ORIGIN=ALLOWED)
        self.assertEqual(response.headers.get("Access-Control-Allow-Origin"), ALLOWED)
        self.assertIs(response.json()["cors_ok"], True)

    @override_settings(CORS_ALLOWED_ORIGINS=[ALLOWED])
    def test_unknown_origin_can_read_health_but_is_told_cors_fails(self):
        """Any page may read the health answer, but it says cors_ok = false."""
        response = self.client.get("/api/health", HTTP_ORIGIN="http://localhost:4173")
        self.assertEqual(response.headers.get("Access-Control-Allow-Origin"), "*")
        self.assertIs(response.json()["cors_ok"], False)

    @override_settings(CORS_ALLOWED_ORIGINS=[ALLOWED])
    def test_other_endpoints_stay_closed_to_unknown_origins(self):
        """The open health answer does not open the rest of the API."""
        response = self.client.get("/api/catalog/", HTTP_ORIGIN="http://localhost:4173")
        self.assertNotIn("Access-Control-Allow-Origin", response.headers)

    def test_health_needs_no_login(self):
        """A stale or wrong token must not break the health check."""
        response = self.client.get("/api/health", HTTP_AUTHORIZATION="Bearer not-a-real-token")
        self.assertEqual(response.status_code, 200)

    def test_post_is_not_allowed(self):
        """Other methods get 405 Method Not Allowed."""
        # enforce_csrf_checks makes the test behave like a real browser call.
        client = Client(enforce_csrf_checks=True)
        response = client.post("/api/health")
        self.assertEqual(response.status_code, 405)


class DashboardSummaryTests(ApiTestCase):
    """GET /api/dashboard/ (staff numbers)."""

    def test_only_staff_can_see_the_numbers(self):
        """401 for visitors, 403 for customers."""
        self.assertEqual(self.client.get("/api/dashboard/").status_code, 401)
        self.assertEqual(client_for(make_user("ana@example.com")).get("/api/dashboard/").status_code, 403)

    def test_counts_and_sales(self):
        """Products, orders to handle, request counts; cancelled orders don't count as sales."""
        from catalog.models import Product, WishlistItem
        from orders.models import Order
        from requests_app.models import CustomRequest

        sold_out = Product.objects.create(name="A", sku="A1", price="10", stock=0)
        Product.objects.create(name="B", sku="B1", price="10", stock=3, is_active=False)
        address = {"full_name": "A", "email": "a@example.com", "phone": "1234567", "address": "x", "city": "y", "postcode": "123"}
        Order.objects.create(total="100.00", **address)
        Order.objects.create(total="50.50", status="shipped", **address)
        Order.objects.create(total="999.00", status="cancelled", **address)
        CustomRequest.objects.create(name="A", email="a@example.com", title="T", description="D")
        CustomRequest.objects.create(
            name="A", email="a@example.com", title="A", description="D", kind="restock", product=sold_out
        )
        WishlistItem.objects.create(user=make_user("fan@example.com"), product=sold_out)

        data = client_for(make_user("boss@example.com", staff=True)).get("/api/dashboard/").data
        self.assertEqual(data["products"], {"shown": 1, "hidden": 1, "out_of_stock": 1})
        self.assertEqual(data["orders"]["to_handle"], 1)
        self.assertEqual(data["orders"]["by_status"]["shipped"], 1)
        self.assertEqual(data["orders"]["sales_total"], "150.50")
        self.assertEqual(data["custom_requests"]["new"], 2)
        self.assertEqual(data["custom_requests"]["open_restock"], 1)
        self.assertEqual(data["most_wished"], [{"id": sold_out.pk, "name": "A", "stock": 0, "saves": 1}])


class ChoicesTests(ApiTestCase):
    """GET /api/choices/ (drop-down lists from the models)."""

    def test_lists_come_from_the_models(self):
        """Public, and each list matches the Django choices."""
        data = self.client.get("/api/choices/").data
        self.assertIn({"value": "TPU", "label": "TPU (flexible)"}, data["materials"])
        self.assertEqual(data["order_statuses"][0], {"value": "pending", "label": "Pending"})
        self.assertEqual(len(data["request_statuses"]), 6)
        self.assertEqual([k["value"] for k in data["request_kinds"]], ["custom", "product", "restock"])
        self.assertEqual(data["product_sorts"][0], {"value": "name", "label": "Name (A-Z)"})
