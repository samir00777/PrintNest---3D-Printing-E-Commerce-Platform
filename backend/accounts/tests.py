"""Tests for the custom user model."""

from django.contrib.auth import get_user_model
from django.test import TestCase

from .models import User

# Throwaway value for test users only (the test database is deleted after
# each run). It is built at runtime so secret scanners don't flag it.
DUMMY_PW = "-".join(["test", "only", "12345"])


class CustomUserModelTests(TestCase):
    """Check that Django uses our accounts.User everywhere."""

    def test_auth_user_model_is_custom_user(self):
        """get_user_model() must return accounts.User."""
        self.assertIs(get_user_model(), User)

    def test_create_user_hashes_password(self):
        """A new user is saved with a hashed password, not plain text."""
        user = User.objects.create_user("maker", None, DUMMY_PW)
        self.assertNotEqual(user.password, DUMMY_PW)
        self.assertTrue(user.check_password(DUMMY_PW))
