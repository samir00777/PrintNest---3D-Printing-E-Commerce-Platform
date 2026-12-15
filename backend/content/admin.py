"""Admin site setup for content."""

from django.contrib import admin

from .models import Faq, StoreSettings


@admin.register(StoreSettings)
class StoreSettingsAdmin(admin.ModelAdmin):
    """One settings row: it can be edited but not added twice or deleted."""

    list_display = ("store_name", "support_email", "updated_at")

    def has_add_permission(self, request):
        """Only allow "Add" while the settings row doesn't exist yet."""
        return not StoreSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        """The settings row must never be deleted."""
        return False


@admin.register(Faq)
class FaqAdmin(admin.ModelAdmin):
    """FAQ list that can be re-ordered and published from the list page."""

    list_display = ("question", "position", "is_published", "updated_at")
    list_editable = ("position", "is_published")
    list_filter = ("is_published",)
    search_fields = ("question", "answer")
