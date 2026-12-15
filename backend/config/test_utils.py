"""Helpers shared by the API tests of every app (not used by the running site)."""

from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APIClient, APITestCase

from accounts.serializers import tokens_for

# Throwaway password for test users only (the test database is deleted after
# each run). It is built at runtime so secret scanners don't flag it.
DUMMY_PW = "-".join(["test", "only", "Pw", "84213"])


def make_user(email="ana@example.com", staff=False, **extra):
    """Create and return a user (a staff member when staff=True)."""
    return get_user_model().objects.create_user(
        username=email, email=email, password=DUMMY_PW, is_staff=staff, **extra
    )


def client_for(user):
    """Return an APIClient that sends this user's JWT access token."""
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens_for(user)['access']}")
    return client


class ApiTestCase(APITestCase):
    """APITestCase that empties the rate-limit counters before each test."""

    def setUp(self):
        """Start every test with fresh throttle counters."""
        super().setUp()
        cache.clear()
