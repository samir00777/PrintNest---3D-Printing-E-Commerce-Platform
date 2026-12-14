"""Tests for project-wide settings and endpoints (CORS, health check)."""

from django.test import TestCase, override_settings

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
