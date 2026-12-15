"""Database models for customer requests (custom prints, missing or sold-out products) and their quotes."""

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from catalog.models import Material, Product


class RequestStatus(models.TextChoices):
    """Where a custom request is: new -> quoted -> accepted -> completed."""

    NEW = "new", "New"
    QUOTED = "quoted", "Quoted"
    ACCEPTED = "accepted", "Accepted"
    DECLINED = "declined", "Declined by customer"
    REJECTED = "rejected", "Rejected by PrintNest"
    COMPLETED = "completed", "Completed"


class RequestKind(models.TextChoices):
    """What the customer is asking for."""

    CUSTOM = "custom", "Custom design"
    PRODUCT = "product", "Product not in the shop"
    RESTOCK = "restock", "Sold-out product"


# Steps staff may take from each status (customers accept/decline quotes).
STAFF_NEXT_STATUSES = {
    RequestStatus.NEW: {RequestStatus.QUOTED, RequestStatus.REJECTED},
    # Staff may send a new price while waiting for the customer.
    RequestStatus.QUOTED: {RequestStatus.QUOTED, RequestStatus.REJECTED},
    RequestStatus.ACCEPTED: {RequestStatus.COMPLETED},
    RequestStatus.DECLINED: set(),
    RequestStatus.REJECTED: set(),
    RequestStatus.COMPLETED: set(),
}


class CustomRequest(models.Model):
    """A customer's request (own design, a product we don't sell, or a sold-out one) and our quote."""

    # Visitors can ask without an account; then user is empty.
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="custom_requests",
    )
    name = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True)

    kind = models.CharField("request type", max_length=10, choices=RequestKind.choices, default=RequestKind.CUSTOM)
    # Filled for "restock" requests: the sold-out shop product they want.
    product = models.ForeignKey(
        Product, on_delete=models.SET_NULL, null=True, blank=True, related_name="requests"
    )
    title = models.CharField("what to print", max_length=120)
    # Required for custom designs and new products (checked in the serializer).
    description = models.TextField(blank=True, help_text="Size, colour, use, deadline...")
    material = models.CharField(max_length=10, choices=Material.choices, default=Material.PLA)
    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1), MaxValueValidator(1000)])
    model_link = models.URLField("link to 3D model", blank=True, help_text="e.g. a Printables or Drive link to the STL.")
    # TODO(week-3): let customers upload the STL file itself.

    status = models.CharField(max_length=10, choices=RequestStatus.choices, default=RequestStatus.NEW)
    quoted_price = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    reply = models.TextField("message to customer", blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        """e.g. "Phone stand (ana@example.com)"."""
        return f"{self.title} ({self.email})"
