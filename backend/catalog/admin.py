"""Admin site setup for the catalog."""

from django.contrib import admin

from .models import Product


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    """Products list with search, filters and quick stock editing."""

    list_display = ("name", "sku", "material", "price", "stock", "is_active")
    list_editable = ("price", "stock", "is_active")
    list_filter = ("material", "is_active")
    search_fields = ("name", "sku", "description")
