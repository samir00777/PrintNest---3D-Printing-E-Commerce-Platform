"""Admin site setup for custom requests."""

from django.contrib import admin

from .models import CustomRequest


@admin.register(CustomRequest)
class CustomRequestAdmin(admin.ModelAdmin):
    """Customer requests list with filters and search."""

    list_display = ("title", "kind", "name", "email", "material", "quantity", "status", "quoted_price", "created_at")
    list_filter = ("status", "kind", "material", "created_at")
    search_fields = ("title", "description", "name", "email")
    readonly_fields = ("user", "created_at", "updated_at")
