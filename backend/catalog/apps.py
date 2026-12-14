"""App configuration for catalog (products, categories and materials)."""

from django.apps import AppConfig


class CatalogConfig(AppConfig):
    """Django settings for the catalog app."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "catalog"
