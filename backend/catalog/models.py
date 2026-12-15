"""Database models for the catalog: ready-made 3D printed products."""

from django.core.validators import MinValueValidator
from django.db import models


class Material(models.TextChoices):
    """Printing materials PrintNest offers (also used by custom requests)."""

    PLA = "PLA", "PLA"
    PETG = "PETG", "PETG"
    ABS = "ABS", "ABS"
    TPU = "TPU", "TPU (flexible)"
    RESIN = "RESIN", "Resin"


class Product(models.Model):
    """A ready-made print customers can buy from the shop."""

    name = models.CharField(max_length=120)
    sku = models.CharField("SKU", max_length=30, unique=True, help_text="Stock code, e.g. PN-001.")
    description = models.TextField(blank=True)
    material = models.CharField(max_length=10, choices=Material.choices, default=Material.PLA)
    price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    stock = models.PositiveIntegerField(default=0, help_text="How many are ready to ship.")
    is_active = models.BooleanField(
        "shown in shop", default=True, help_text="Untick to hide the product without deleting it."
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # TODO(week-3): product photos and categories.

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs):
        """Keep SKUs in one style: no spaces around, upper case."""
        self.sku = self.sku.strip().upper()
        super().save(*args, **kwargs)

    @property
    def in_stock(self):
        """True when at least one is ready to ship."""
        return self.stock > 0

    def __str__(self):
        """Show the name and SKU in the admin."""
        return f"{self.name} ({self.sku})"
