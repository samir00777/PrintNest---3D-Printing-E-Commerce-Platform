"""Business rules for reviews: who may review which product."""

from orders.models import OrderItem, OrderStatus

from .models import Review


def delivered_product_ids(user):
    """IDs of the products this user has received (orders marked delivered)."""
    return set(
        OrderItem.objects.filter(order__user=user, order__status=OrderStatus.DELIVERED, product__isnull=False)
        .values_list("product_id", flat=True)
    )


def can_review(user, product):
    """True if the user received this product and has not reviewed it yet."""
    if not user.is_authenticated:
        return False
    if product.pk not in delivered_product_ids(user):
        return False
    return not Review.objects.filter(user=user, product=product).exists()


def products_to_review(user):
    """IDs of received products the user has not reviewed yet."""
    reviewed = set(Review.objects.filter(user=user).values_list("product_id", flat=True))
    return delivered_product_ids(user) - reviewed
