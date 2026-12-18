"""Discount coupon rules: is a code valid for this cart, and how much does it take off?"""

from decimal import ROUND_HALF_UP, Decimal

from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .models import Coupon, CouponKind

CENT = Decimal("0.01")


def normalize(code):
    """Codes are compared in capitals without spaces around them."""
    return (code or "").strip().upper()


def discount_for(coupon, items_total):
    """Money the coupon takes off these items (never more than the items cost)."""
    if coupon.kind == CouponKind.PERCENT:
        amount = items_total * coupon.value / Decimal("100")
        if coupon.max_discount is not None:
            amount = min(amount, coupon.max_discount)
    else:
        amount = coupon.value
    return min(amount, items_total).quantize(CENT, rounding=ROUND_HALF_UP)


def check_coupon(code, items_total, lock=False):
    """Find the coupon and check it can be used on an order of items_total.

    Args:
        code: What the customer typed.
        items_total: The items total (without delivery).
        lock: Lock the coupon row (at checkout) so two orders can't take its last use.

    Returns:
        (coupon, discount)

    Raises:
        ValidationError: {"coupon": [reason]} when it can't be used.
    """
    coupons = Coupon.objects.select_for_update() if lock else Coupon.objects
    coupon = coupons.filter(code=normalize(code), is_active=True).first()
    if coupon is None:
        raise ValidationError({"coupon": ["This coupon code is not valid."]})
    if coupon.valid_until and coupon.valid_until < timezone.now():
        raise ValidationError({"coupon": ["This coupon has expired."]})
    if coupon.usage_limit is not None and coupon.times_used >= coupon.usage_limit:
        raise ValidationError({"coupon": ["This coupon has been used up."]})
    if items_total < coupon.min_order:
        raise ValidationError({"coupon": [f"This coupon needs items worth at least Rs. {coupon.min_order}."]})
    return coupon, discount_for(coupon, items_total)
