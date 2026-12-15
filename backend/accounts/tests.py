"""Tests for the custom user model and the accounts API."""

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework_simplejwt.tokens import AccessToken

from config.test_utils import DUMMY_PW, ApiTestCase, client_for, make_user

from .models import User

REGISTER = "/api/auth/register/"
LOGIN = "/api/auth/login/"
REFRESH = "/api/auth/refresh/"
LOGOUT = "/api/auth/logout/"
ME = "/api/auth/me/"

# Too short and too common: Django must refuse it.
WEAK_PW = "pass"


class CustomUserModelTests(TestCase):
    """Check that Django uses our accounts.User everywhere."""

    def test_auth_user_model_is_custom_user(self):
        """get_user_model() must return accounts.User."""
        self.assertIs(get_user_model(), User)

    def test_create_user_hashes_password(self):
        """A new user is saved with a hashed password, not plain text."""
        user = User.objects.create_user("maker", "maker@example.com", DUMMY_PW)
        self.assertNotEqual(user.password, DUMMY_PW)
        self.assertTrue(user.check_password(DUMMY_PW))

    def test_email_is_saved_in_lower_case(self):
        """Emails are stored lower case, so logins match any letter case."""
        user = User.objects.create_user("x", "  Mixed.Case@Example.COM ", DUMMY_PW)
        self.assertEqual(user.email, "mixed.case@example.com")


class RegisterTests(ApiTestCase):
    """POST /api/auth/register/."""

    def valid(self, **changes):
        """Return a valid sign-up body, with optional changes."""
        body = {"first_name": "Ana", "last_name": "Rao", "email": "Ana@Example.com", "password": DUMMY_PW}
        body.update(changes)
        return body

    def test_register_creates_customer_and_returns_tokens(self):
        """A good form creates a non-staff user and logs them in."""
        response = self.client.post(REGISTER, self.valid(), format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["user"]["email"], "ana@example.com")
        self.assertFalse(response.data["user"]["is_staff"])
        self.assertNotIn("password", response.data["user"])
        token = AccessToken(response.data["access"])
        self.assertEqual(token["name"], "Ana Rao")
        self.assertFalse(token["is_staff"])
        self.assertTrue(User.objects.get(email="ana@example.com").check_password(DUMMY_PW))

    def test_register_cannot_make_staff(self):
        """Sending is_staff=true is ignored."""
        self.client.post(REGISTER, self.valid(is_staff=True), format="json")
        self.assertFalse(User.objects.get(email="ana@example.com").is_staff)

    def test_duplicate_email_any_case_is_refused(self):
        """The same email in another letter case is still a duplicate."""
        make_user("ana@example.com")
        response = self.client.post(REGISTER, self.valid(email="ANA@example.com"), format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_weak_password_is_refused(self):
        """Django's password rules apply (too short and too common)."""
        response = self.client.post(REGISTER, self.valid(password=WEAK_PW), format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)

    def test_missing_fields_are_listed(self):
        """An empty form names every required field."""
        response = self.client.post(REGISTER, {}, format="json")
        self.assertEqual(response.status_code, 400)
        for field in ("first_name", "email", "password"):
            self.assertIn(field, response.data)


class LoginTests(ApiTestCase):
    """POST /api/auth/login/, refresh and logout."""

    def setUp(self):
        """One customer and one staff member."""
        super().setUp()
        self.customer = make_user("ana@example.com", first_name="Ana")
        self.staff = make_user("boss@example.com", staff=True)

    def login(self, email, password=DUMMY_PW):
        """Send a login request."""
        return self.client.post(LOGIN, {"email": email, "password": password}, format="json")

    def test_login_returns_tokens_and_user(self):
        """Right email + password gives both tokens and the user."""
        response = self.login("ana@example.com")
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["email"], "ana@example.com")

    def test_login_email_is_not_case_sensitive(self):
        """Upper-case letters in the email still log in."""
        self.assertEqual(self.login("ANA@Example.com").status_code, 200)

    def test_wrong_password_gives_one_clear_message(self):
        """Wrong password: 401 that doesn't say which part was wrong."""
        response = self.login("ana@example.com", "wrong-password-1")
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["detail"], "Wrong email or password.")

    def test_unknown_email_gives_same_message(self):
        """An unknown email gets the very same answer (no account guessing)."""
        response = self.login("nobody@example.com")
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["detail"], "Wrong email or password.")

    def test_inactive_user_cannot_log_in(self):
        """A switched-off account can't log in."""
        self.customer.is_active = False
        self.customer.save()
        self.assertEqual(self.login("ana@example.com").status_code, 401)

    def test_staff_flag_is_in_the_token(self):
        """The token says who is staff (the frontend uses it to show admin pages)."""
        self.assertTrue(AccessToken(self.login("boss@example.com").data["access"])["is_staff"])
        self.assertFalse(AccessToken(self.login("ana@example.com").data["access"])["is_staff"])

    def test_refresh_gives_new_tokens_and_blocks_the_old_one(self):
        """A refresh token works once; then it is blacklisted."""
        old = self.login("ana@example.com").data["refresh"]
        response = self.client.post(REFRESH, {"refresh": old}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertNotEqual(response.data["refresh"], old)
        self.assertEqual(self.client.post(REFRESH, {"refresh": old}, format="json").status_code, 401)

    def test_logout_blocks_the_refresh_token(self):
        """After logout the refresh token can't make new access tokens."""
        refresh = self.login("ana@example.com").data["refresh"]
        self.assertEqual(self.client.post(LOGOUT, {"refresh": refresh}, format="json").status_code, 204)
        self.assertEqual(self.client.post(REFRESH, {"refresh": refresh}, format="json").status_code, 401)

    def test_logout_needs_a_valid_token(self):
        """Logout without a token, or with a fake one, is a 400."""
        self.assertEqual(self.client.post(LOGOUT, {}, format="json").status_code, 400)
        self.assertEqual(self.client.post(LOGOUT, {"refresh": "abc"}, format="json").status_code, 400)

    def test_too_many_logins_are_slowed_down(self):
        """The 21st login try within a minute gets 429 Too Many Requests."""
        for _ in range(20):
            self.login("ana@example.com", "wrong-password-1")
        self.assertEqual(self.login("ana@example.com").status_code, 429)


class MeTests(ApiTestCase):
    """GET / PATCH /api/auth/me/."""

    def test_needs_login(self):
        """Without a token the profile is not shown."""
        self.assertEqual(self.client.get(ME).status_code, 401)

    def test_fake_token_is_refused(self):
        """A token the server did not sign is refused (the old dev login)."""
        self.client.credentials(HTTP_AUTHORIZATION="Bearer aaa.bbb.ccc")
        self.assertEqual(self.client.get(ME).status_code, 401)

    def test_get_and_update_own_name(self):
        """A user can read their profile and change their name, but not staff rights."""
        user = make_user("ana@example.com")
        client = client_for(user)
        self.assertEqual(client.get(ME).data["email"], "ana@example.com")
        response = client.patch(ME, {"first_name": "Anita", "is_staff": True, "email": "x@y.com"}, format="json")
        self.assertEqual(response.status_code, 200)
        user.refresh_from_db()
        self.assertEqual(user.first_name, "Anita")
        self.assertFalse(user.is_staff)
        self.assertEqual(user.email, "ana@example.com")
