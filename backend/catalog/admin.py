"""Admin site setup for the catalog."""

from django.contrib import admin

from .models import Category, Product, Review, WishlistItem


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    """Categories, ordered by position; the slug is filled from the name."""

    list_display = ("name", "slug", "icon", "position")
    list_editable = ("position",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    """Products list with search, filters and quick stock editing."""

    list_display = ("name", "sku", "category", "material", "price", "stock", "is_featured", "is_active")
    list_editable = ("price", "stock", "is_featured", "is_active")
    list_filter = ("category", "material", "is_featured", "is_active")
    search_fields = ("name", "sku", "description")


@admin.register(WishlistItem)
class WishlistItemAdmin(admin.ModelAdmin):
    """Which products customers saved (read-only, for insight)."""

    list_display = ("user", "product", "added_at")
    search_fields = ("user__email", "product__name")
    readonly_fields = ("user", "product", "added_at")


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    """Product reviews; untick "visible" to hide one from the shop."""

    list_display = ("product", "user", "rating", "title", "is_visible", "created_at")
    list_editable = ("is_visible",)
    list_filter = ("rating", "is_visible")
    search_fields = ("product__name", "user__email", "title", "text")
