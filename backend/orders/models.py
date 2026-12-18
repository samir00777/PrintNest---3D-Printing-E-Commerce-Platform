"""Database models for orders of ready-made products."""

import secrets

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

# Letters and digits that are hard to mix up when read aloud (no 0/O, 1/I).
NUMBER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def new_order_number():
    """Return an unused order number like "PN-7K3QX9AB" (hard to guess)."""
    while True:
        number = "PN-" + "".join(secrets.choice(NUMBER_ALPHABET) for _ in range(8))
        if not Order.objects.filter(number=number).exists():
            return number


class OrderStatus(models.TextChoices):
    """Where an order is in its life."""

    PENDING = "pending", "Pending"
    CONFIRMED = "confirmed", "Confirmed"
    PRINTING = "printing", "Printing"
    SHIPPED = "shipped", "Shipped"
    DELIVERED = "delivered", "Delivered"
    CANCELLED = "cancelled", "Cancelled"


# Which status may come next. Delivered and cancelled orders are final.
NEXT_STATUSES = {
    OrderStatus.PENDING: {OrderStatus.CONFIRMED, OrderStatus.CANCELLED},
    OrderStatus.CONFIRMED: {OrderStatus.PRINTING, OrderStatus.CANCELLED},
    OrderStatus.PRINTING: {OrderStatus.SHIPPED, OrderStatus.CANCELLED},
    OrderStatus.SHIPPED: {OrderStatus.DELIVERED},
    OrderStatus.DELIVERED: set(),
    OrderStatus.CANCELLED: set(),
}


class Order(models.Model):
    """One checkout: who ordered, where it goes, its status and total."""

    number = models.CharField(max_length=12, unique=True, editable=False)
    # SET_NULL keeps the order (for the shop's records) if the account is deleted.
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="orders"
    )
    status = models.CharField(max_length=10, choices=OrderStatus.choices, default=OrderStatus.PENDING)

    # Delivery details, copied from the checkout form.
    full_name = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    address = models.TextField()
    city = models.CharField(max_length=80)
    postcode = models.CharField(max_length=10)
    note = models.TextField(blank=True)

    # Worked out by the server from the products' prices (never sent by the browser).
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # The total includes delivery (see DELIVERY_FEE in services.py).
    # TODO(week-3): online payment.

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        """Give new orders their number."""
        if not self.number:
            self.number = new_order_number()
        super().save(*args, **kwargs)

    def can_change_to(self, new_status):
        """True if the order may move from its current status to new_status."""
        return new_status in NEXT_STATUSES[self.status]

    def __str__(self):
        """The order number."""
        return self.number


class OrderItem(models.Model):
    """One product line in an order, with the price at the time of ordering."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    # SET_NULL: deleting a product later must not delete old orders.
    product = models.ForeignKey("catalog.Product", on_delete=models.SET_NULL, null=True)
    # Copies, so the order still shows the right name/price if the product changes.
    product_name = models.CharField(max_length=120)
    sku = models.CharField(max_length=30)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])

    @property
    def line_total(self):
        """Price times quantity."""
        return self.unit_price * self.quantity

    def __str__(self):
        """e.g. "2 x Spiral vase"."""
        return f"{self.quantity} x {self.product_name}"


class OrderStatusChange(models.Model):
    """When an order reached a status: the steps of the order timeline."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="history")
    status = models.CharField(max_length=10, choices=OrderStatus.choices)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self):
        """e.g. "PN-7K3QX9AB: Shipped"."""
        return f"{self.order}: {self.get_status_display()}"
