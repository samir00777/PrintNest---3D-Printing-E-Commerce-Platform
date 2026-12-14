"""App configuration for orders (cart, orders and order status)."""

from django.apps import AppConfig


class OrdersConfig(AppConfig):
    """Django settings for the orders app."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "orders"
