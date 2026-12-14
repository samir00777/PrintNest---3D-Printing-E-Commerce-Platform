"""App configuration for accounts (custom user model and auth)."""

from django.apps import AppConfig


class AccountsConfig(AppConfig):
    """Django settings for the accounts app."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "accounts"
