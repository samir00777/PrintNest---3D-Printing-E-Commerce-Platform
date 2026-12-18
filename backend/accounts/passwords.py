"""Password reset by email and password change (Django's own token checks)."""

import logging

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

from .models import User

logger = logging.getLogger(__name__)


def send_reset_link(email):
    """Email a password reset link if an active account uses this email.

    Says nothing either way, so nobody can find out which emails have accounts.
    """
    user = User.objects.filter(email__iexact=email, is_active=True).first()
    if user is None:
        return
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    link = f"{settings.FRONTEND_URL}/#/reset-password?uid={uid}&token={token}"
    body = (
        f"Hello {user.first_name or 'there'},\n\n"
        "Someone asked to reset the password of your PrintNest account.\n"
        f"To choose a new password, open this link (it works once, for 3 days):\n{link}\n\n"
        "If you did not ask for this, ignore this email: your password stays the same.\n"
    )
    try:
        send_mail("Reset your PrintNest password", body, settings.DEFAULT_FROM_EMAIL, [user.email])
    except Exception:  # noqa: BLE001 - the mail server is down: log it, answer the same
        logger.exception("Could not send the password reset email to %s", user.email)


def user_from_reset_link(uid, token):
    """The user a reset link belongs to, or None if the link is wrong or used."""
    try:
        user = User.objects.get(pk=force_str(urlsafe_base64_decode(uid)), is_active=True)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        return None
    # The token changes when the password changes, so a link works only once.
    return user if default_token_generator.check_token(user, token) else None


def log_out_everywhere(user):
    """Block every refresh token of this user (all devices must log in again)."""
    for token in OutstandingToken.objects.filter(user=user):
        BlacklistedToken.objects.get_or_create(token=token)


def set_new_password(user, password):
    """Save the new password and log the user out on every device."""
    user.set_password(password)
    user.save(update_fields=["password"])
    log_out_everywhere(user)
