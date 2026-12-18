"""Admin site setup for orders."""

from django.contrib import admin

from .models import Coupon, Order, OrderItem


class OrderItemInline(admin.TabularInline):
    """Order lines shown inside the order page (read-only: they are history)."""

    model = OrderItem
    extra = 0
    can_delete = False
    readonly_fields = ("product", "product_name", "sku", "unit_price", "quantity")

    def has_add_permission(self, request, obj=None):
        """Lines are made at checkout only."""
        return False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    """Orders list with filters and search.

    The status is shown read-only here: change it from the PrintNest admin
    pages (or the API), which check the allowed steps and fix the stock.
    """

    list_display = ("number", "full_name", "email", "status", "total", "created_at")
    list_filter = ("status", "created_at")
    search_fields = ("number", "full_name", "email", "phone")
    readonly_fields = ("number", "user", "status", "total", "created_at", "updated_at")
    inlines = [OrderItemInline]


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    """Discount coupons: switch one off with "active"."""

    list_display = ("code", "kind", "value", "min_order", "is_active", "valid_until", "times_used", "usage_limit")
    list_editable = ("is_active",)
    list_filter = ("kind", "is_active")
    search_fields = ("code", "description")
    readonly_fields = ("times_used",)
