"""Admin site setup for custom requests."""

from django.contrib import admin

from .models import CustomRequest


@admin.register(CustomRequest)
class CustomRequestAdmin(admin.ModelAdmin):
    """Custom requests list with filters and search."""

    list_display = ("title", "name", "email", "material", "quantity", "status", "quoted_price", "created_at")
    list_filter = ("status", "material", "created_at")
    search_fields = ("title", "description", "name", "email")
    readonly_fields = ("user", "created_at", "updated_at")
