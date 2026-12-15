"""Database models for content: store settings and FAQ entries."""

from django.db import models


class StoreSettings(models.Model):
    """Shop-wide settings. There is only ever one row (id 1); use load()."""

    store_name = models.CharField(max_length=80, default="PrintNest")
    support_email = models.EmailField(blank=True, help_text="Customers see this on order emails.")
    about = models.TextField("short description", blank=True, help_text="Shown in the website footer.")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "store settings"
        verbose_name_plural = "store settings"

    def save(self, *args, **kwargs):
        """Always save as row 1, so a second settings row can never appear."""
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        """Return the settings row, creating it with defaults the first time."""
        settings, _created = cls.objects.get_or_create(pk=1)
        return settings

    def __str__(self):
        """Name shown in the admin."""
        return "Store settings"


class Faq(models.Model):
    """One question and answer on the FAQ page."""

    question = models.CharField(max_length=200)
    answer = models.TextField()
    position = models.PositiveIntegerField(default=0, help_text="Lower numbers are shown first.")
    is_published = models.BooleanField(default=True, help_text="Untick to hide it from the website.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["position", "id"]
        verbose_name = "FAQ entry"
        verbose_name_plural = "FAQ entries"

    def __str__(self):
        """The question, for the admin list."""
        return self.question
