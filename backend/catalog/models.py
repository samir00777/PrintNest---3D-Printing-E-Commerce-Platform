"""Database models for the catalog: categories, products, wishlists and reviews."""

import uuid
from pathlib import Path

from django.conf import settings
from django.core.validators import FileExtensionValidator, MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models

from .validators import validate_product_image


class Material(models.TextChoices):
    """Printing materials PrintNest offers (also used by custom requests)."""

    PLA = "PLA", "PLA"
    PETG = "PETG", "PETG"
    ABS = "ABS", "ABS"
    TPU = "TPU", "TPU (flexible)"
    RESIN = "RESIN", "Resin"


class Category(models.Model):
    """A group of products in the shop, e.g. "Laptop stands"."""

    name = models.CharField(max_length=60, unique=True)
    slug = models.SlugField(max_length=60, unique=True, help_text="Used in links, e.g. laptop-stands.")
    icon = models.CharField(
        max_length=40,
        default="box-seam",
        validators=[RegexValidator(r"^[a-z0-9-]+$", "Use an icon name like laptop or box-seam.")],
        help_text="Bootstrap icon name, e.g. laptop (see icons.getbootstrap.com).",
    )
    description = models.CharField(max_length=200, blank=True)
    position = models.PositiveIntegerField(default=0, help_text="Lower numbers are shown first.")

    class Meta:
        ordering = ["position", "name"]
        verbose_name_plural = "categories"

    def __str__(self):
        """The category name."""
        return self.name


def product_image_path(product, filename):
    """Save photos under a random name, so a file name typed by staff is never used."""
    return f"products/{uuid.uuid4().hex}{Path(filename).suffix.lower()}"


class Product(models.Model):
    """A ready-made print customers can buy from the shop."""

    name = models.CharField(max_length=120)
    sku = models.CharField("SKU", max_length=30, unique=True, help_text="Stock code, e.g. PN-001.")
    # SET_NULL: deleting a category keeps its products (they become "uncategorised").
    category = models.ForeignKey(
        Category, on_delete=models.SET_NULL, null=True, blank=True, related_name="products"
    )
    description = models.TextField(blank=True)
    material = models.CharField(max_length=10, choices=Material.choices, default=Material.PLA)
    price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    stock = models.PositiveIntegerField(default=0, help_text="How many are ready to ship. 0 = sold out.")
    image = models.FileField(
        "photo",
        upload_to=product_image_path,
        blank=True,
        validators=[FileExtensionValidator(["jpg", "jpeg", "png", "webp"]), validate_product_image],
        help_text="JPG, PNG or WebP, up to 2 MB.",
    )
    is_featured = models.BooleanField("featured on home page", default=False)
    is_active = models.BooleanField(
        "shown in shop", default=True, help_text="Untick to hide the product without deleting it."
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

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


class WishlistItem(models.Model):
    """A product a customer saved for later."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="wishlist_items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="wishlisted_by")
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-added_at"]
        constraints = [
            # The same product can be in a wishlist only once.
            models.UniqueConstraint(fields=["user", "product"], name="unique_wishlist_item"),
        ]

    def __str__(self):
        """e.g. "ana@example.com -> Flexi dragon"."""
        return f"{self.user} -> {self.product.name}"


class Review(models.Model):
    """A customer's star rating and comment on a product they received.

    Who may write one is decided in services.can_review (only after delivery).
    """

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="reviews")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews")
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    title = models.CharField(max_length=80, blank=True)
    text = models.TextField(max_length=1000, blank=True)
    is_visible = models.BooleanField(default=True, help_text="Untick to hide it from the shop.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            # One review per customer and product (they can edit it).
            models.UniqueConstraint(fields=["user", "product"], name="unique_review_per_user"),
        ]

    def __str__(self):
        """e.g. "5 stars: Flexi dragon (ana@example.com)"."""
        return f"{self.rating} stars: {self.product.name} ({self.user})"
