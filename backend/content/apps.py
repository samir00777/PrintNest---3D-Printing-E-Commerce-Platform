"""App configuration for content (pages, FAQ and banners)."""

from django.apps import AppConfig


class ContentConfig(AppConfig):
    """Django settings for the content app."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "content"
