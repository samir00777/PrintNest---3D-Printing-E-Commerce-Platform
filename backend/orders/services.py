"""Business rules for orders: placing an order and changing its status.

Kept out of the views so the rules are in one place and easy to test.
"""

from collections import Counter
from dataclasses import dataclass
from decimal import Decimal

from django.db import transaction
from django.db.models import F
from rest_framework.exceptions import ValidationError

from catalog.models import Product

from . import emails
from .coupons import check_coupon
from .models import Order, OrderItem, OrderStatus, OrderStatusChange

# How customers get their order and pay for it, for now: free delivery, and
# they pay when it arrives. Change these here; the cart page only shows them.
# TODO(week-3): online payment.
DELIVERY_FEE = Decimal("0.00")
PAYMENT_NOTE = "Pay on delivery: cash or UPI when your order arrives."


@dataclass
class CartLine:
    """One cart line priced from the database (product is None if unavailable)."""

    product_id: int
    product: Product | None
    quantity: int
    problem: str = ""

    @property
    def line_total(self):
        """Price times quantity (0 for an unavailable product)."""
        return self.product.price * self.quantity if self.product else Decimal("0")


def price_cart(items, lock=False):
    """Price cart items with database prices and check the stock.

    Args:
        items: List of {"product": <id>, "quantity": <int>}. The same
            product twice counts as one line.
        lock: Lock the product rows (during checkout) so two checkouts
            can't sell the last item twice.

    Returns:
        A list of CartLine. A line's `problem` says what is wrong with it.
    """
    wanted = Counter()
    for item in items:
        wanted[item["product"]] += item["quantity"]

    products = Product.objects.filter(pk__in=wanted, is_active=True)
    if lock:
        products = products.select_for_update()
    else:
        # Preview only: also fetch the category for the cart pictures.
        products = products.select_related("category")
    products = products.in_bulk()

    lines = []
    for product_id, quantity in wanted.items():
        product = products.get(product_id)
        line = CartLine(product_id, product, quantity)
        if product is None:
            line.problem = "This product is not available any more."
        elif product.stock < quantity:
            line.problem = f"Only {product.stock} left of {product.name}."
        lines.append(line)
    return lines


def cart_total(lines):
    """Sum of all line totals (the items only, without delivery)."""
    return sum((line.line_total for line in lines), Decimal("0"))


def delivery_fee(lines):
    """What delivery costs for these lines (0 for an empty cart)."""
    return DELIVERY_FEE if lines else Decimal("0")


def order_total(lines):
    """What the customer pays: the items plus delivery."""
    return cart_total(lines) + delivery_fee(lines)


@transaction.atomic
def place_order(user, items, delivery, coupon_code=""):
    """Create an order, work out the total and take the items out of stock.

    Args:
        user: The logged-in customer.
        items: List of {"product": <id>, "quantity": <int>}.
        delivery: Dict with full_name, email, phone, address, city, postcode, note.
        coupon_code: Optional discount code (checked again here, and counted).

    Returns:
        The new Order.

    Raises:
        ValidationError: if a product is unknown, hidden or doesn't have
            enough stock. Nothing is saved in that case.
    """
    lines = price_cart(items, lock=True)
    problems = [line.problem for line in lines if line.problem]
    if problems:
        raise ValidationError({"items": problems})

    coupon, discount = None, Decimal("0")
    if coupon_code:
        coupon, discount = check_coupon(coupon_code, cart_total(lines), lock=True)
        coupon.times_used = F("times_used") + 1
        coupon.save(update_fields=["times_used"])

    order = Order.objects.create(
        user=user,
        total=order_total(lines) - discount,
        discount=discount,
        coupon_code=coupon.code if coupon else "",
        **delivery,
    )
    for line in lines:
        OrderItem.objects.create(
            order=order,
            product=line.product,
            product_name=line.product.name,
            sku=line.product.sku,
            unit_price=line.product.price,
            quantity=line.quantity,
        )
        Product.objects.filter(pk=line.product_id).update(stock=F("stock") - line.quantity)
    OrderStatusChange.objects.create(order=order, status=order.status)
    emails.order_placed(order)
    return order


@transaction.atomic
def change_status(order, new_status):
    """Move an order to a new status, following the allowed steps.

    Cancelling puts the items back in stock.

    Raises:
        ValidationError: if the step is not allowed (e.g. delivered -> pending).
    """
    if not order.can_change_to(new_status):
        old_label = OrderStatus(order.status).label
        new_label = OrderStatus(new_status).label
        raise ValidationError({"status": [f"An order can't go from {old_label} to {new_label}."]})

    if new_status == OrderStatus.CANCELLED:
        for item in order.items.exclude(product=None):
            Product.objects.filter(pk=item.product_id).update(stock=F("stock") + item.quantity)

    order.status = new_status
    order.save(update_fields=["status", "updated_at"])
    OrderStatusChange.objects.create(order=order, status=new_status)
    emails.status_changed(order)
    return order


# The normal steps of an order, in order (cancelled can end it early).
TIMELINE_STEPS = [
    OrderStatus.PENDING,
    OrderStatus.CONFIRMED,
    OrderStatus.PRINTING,
    OrderStatus.SHIPPED,
    OrderStatus.DELIVERED,
]
# Timeline words that read better than the status name.
TIMELINE_LABELS = {OrderStatus.PENDING: "Order placed"}


def order_timeline(order):
    """The order's steps for the timeline: what happened when, and what comes next.

    Returns:
        A list of {"status", "label", "done", "at"} in step order. A
        cancelled order ends with a "Cancelled" step after its last done step.
    """
    reached = {}
    for change in order.history.all():
        reached.setdefault(change.status, change.created_at)
    steps = []
    for step in TIMELINE_STEPS:
        done = step in reached
        if order.status == OrderStatus.CANCELLED and not done:
            break  # a cancelled order shows no future steps
        label = TIMELINE_LABELS.get(step, step.label)
        steps.append({"status": step.value, "label": label, "done": done, "at": reached.get(step)})
    if order.status == OrderStatus.CANCELLED:
        steps.append({"status": "cancelled", "label": "Cancelled", "done": True, "at": reached.get(OrderStatus.CANCELLED)})
    return steps
