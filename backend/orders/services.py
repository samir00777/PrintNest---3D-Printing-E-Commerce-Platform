"""Business rules for orders: placing an order and changing its status.

Kept out of the views so the rules are in one place and easy to test.
"""

from collections import Counter

from django.db import transaction
from django.db.models import F
from rest_framework.exceptions import ValidationError

from catalog.models import Product

from .models import Order, OrderItem, OrderStatus


@transaction.atomic
def place_order(user, items, delivery):
    """Create an order, work out the total and take the items out of stock.

    Args:
        user: The logged-in customer.
        items: List of {"product": <id>, "quantity": <int>}.
        delivery: Dict with full_name, email, phone, address, city, postcode, note.

    Returns:
        The new Order.

    Raises:
        ValidationError: if a product is unknown, hidden or doesn't have
            enough stock. Nothing is saved in that case.
    """
    # The same product twice in the cart counts as one line.
    wanted = Counter()
    for item in items:
        wanted[item["product"]] += item["quantity"]

    # Lock the product rows so two checkouts can't sell the last item twice.
    products = Product.objects.select_for_update().filter(pk__in=wanted, is_active=True).in_bulk()

    problems = []
    for product_id, quantity in wanted.items():
        product = products.get(product_id)
        if product is None:
            problems.append(f"Product {product_id} is not available any more.")
        elif product.stock < quantity:
            problems.append(f"Only {product.stock} left of {product.name}.")
    if problems:
        raise ValidationError({"items": problems})

    order = Order.objects.create(user=user, **delivery)
    total = 0
    for product_id, quantity in wanted.items():
        product = products[product_id]
        OrderItem.objects.create(
            order=order,
            product=product,
            product_name=product.name,
            sku=product.sku,
            unit_price=product.price,
            quantity=quantity,
        )
        total += product.price * quantity
        Product.objects.filter(pk=product.pk).update(stock=F("stock") - quantity)

    order.total = total
    order.save(update_fields=["total"])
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
    return order
