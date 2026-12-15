"""Tests for project-wide settings and endpoints (CORS, health check)."""

from django.test import Client, TestCase, override_settings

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
