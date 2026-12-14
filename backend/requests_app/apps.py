"""App configuration for requests_app (custom 3D print requests and quotes)."""

from django.apps import AppConfig


class RequestsAppConfig(AppConfig):
    """Django settings for the requests_app app."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "requests_app"
