"""Database models for orders of ready-made products."""

import secrets
from decimal import Decimal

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
    # Discount code used at checkout and the money it took off the items.
    coupon_code = models.CharField(max_length=30, blank=True)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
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

    @property
    def items_total(self):
        """The order lines added up (price at checkout x quantity)."""
        return sum((item.unit_price * item.quantity for item in self.items.all()), Decimal("0"))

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


class CouponKind(models.TextChoices):
    """How a coupon takes money off."""

    PERCENT = "percent", "Percent off the items"
    AMOUNT = "amount", "Fixed amount off"


class Coupon(models.Model):
    """A discount code customers type at checkout. The rules are in coupons.py."""

    code = models.CharField(max_length=30, unique=True, help_text="What customers type, e.g. WELCOME10 (saved in capitals).")
    description = models.CharField(max_length=120, blank=True, help_text="Shown in the cart, e.g. 10% off your first order.")
    kind = models.CharField(max_length=10, choices=CouponKind.choices, default=CouponKind.PERCENT)
    value = models.DecimalField(
        max_digits=8, decimal_places=2, validators=[MinValueValidator(Decimal("0.01"))],
        help_text="Percent (e.g. 10) or rupees (e.g. 100).",
    )
    min_order = models.DecimalField(
        "minimum order", max_digits=10, decimal_places=2, default=0, validators=[MinValueValidator(0)],
        help_text="Items total needed to use it (0 = any order).",
    )
    max_discount = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)],
        help_text="Percent coupons: the most it can take off (empty = no limit).",
    )
    is_active = models.BooleanField(default=True)
    valid_until = models.DateTimeField(null=True, blank=True, help_text="Empty = no end date.")
    usage_limit = models.PositiveIntegerField(null=True, blank=True, help_text="How many orders may use it (empty = no limit).")
    times_used = models.PositiveIntegerField(default=0, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        """Codes are stored in capitals, so "welcome10" = "WELCOME10"."""
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        """The code."""
        return self.code
