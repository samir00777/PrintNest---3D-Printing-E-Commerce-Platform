"""Database models for user accounts."""

from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """PrintNest user (customers and staff).

    People log in with their email address, so it must be unique.
    `username` is still kept (Django's admin and tools use it); the
    register API fills it with the email.
    """

    email = models.EmailField("email address", unique=True)

    # Log in with email + password (also in the Django admin login).
    USERNAME_FIELD = "email"
    # Asked by `manage.py createsuperuser` besides email and password.
    REQUIRED_FIELDS = ["username"]

    # TODO(week-3): add customer profile fields (phone, default address).

    def save(self, *args, **kwargs):
        """Store emails in lower case so "Ana@X.com" and "ana@x.com" match."""
        if self.email:
            self.email = self.email.strip().lower()
        super().save(*args, **kwargs)

    def __str__(self):
        """Show the email in the admin and the shell."""
        return self.email or self.username
