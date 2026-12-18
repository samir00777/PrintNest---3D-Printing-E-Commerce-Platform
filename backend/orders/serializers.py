"""Serializers for the orders API."""

import re

from rest_framework import serializers

from .models import Coupon, Order, OrderItem, OrderStatus
from .services import order_timeline, place_order


class OrderItemSerializer(serializers.ModelSerializer):
    """One order line as JSON."""

    line_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ["product", "product_name", "sku", "unit_price", "quantity", "line_total"]


class OrderSerializer(serializers.ModelSerializer):
    """A full order, for its customer and for staff."""

    items = OrderItemSerializer(many=True, read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    customer = serializers.EmailField(source="user.email", read_only=True, default=None)
    next_statuses = serializers.SerializerMethodField()
    timeline = serializers.SerializerMethodField()
    items_total = serializers.SerializerMethodField()
    delivery_fee = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id", "number", "status", "status_label", "next_statuses", "customer",
            "full_name", "email", "phone", "address", "city", "postcode", "note",
            "items_total", "coupon_code", "discount", "delivery_fee", "total",
            "items", "timeline", "created_at", "updated_at",
        ]

    def get_items_total(self, order):
        """The lines added up, before the coupon and delivery (for invoices)."""
        return f"{order.items_total:.2f}"

    def get_delivery_fee(self, order):
        """What delivery cost: total = items - discount + delivery."""
        return f"{order.total - order.items_total + order.discount:.2f}"

    def get_timeline(self, order):
        """The order's steps with dates (see services.order_timeline)."""
        return order_timeline(order)

    def get_next_statuses(self, order):
        """The statuses staff may pick next, in the normal order of work."""
        allowed = [s for s in OrderStatus if order.can_change_to(s)]
        return [{"value": s.value, "label": s.label} for s in allowed]


class CartItemSerializer(serializers.Serializer):
    """One cart line sent by the browser: only a product id and a quantity."""

    product = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=100)


class CartPreviewSerializer(serializers.Serializer):
    """The cart to price: only product ids and quantities, and an optional coupon."""

    items = CartItemSerializer(many=True, max_length=50)
    coupon = serializers.CharField(max_length=30, required=False, allow_blank=True)


class CartLineSerializer(serializers.Serializer):
    """One priced cart line, for showing the cart."""

    product = serializers.IntegerField(source="product_id")
    product_name = serializers.CharField(source="product.name", default=None)
    sku = serializers.CharField(source="product.sku", default=None)
    unit_price = serializers.DecimalField(source="product.price", max_digits=10, decimal_places=2, default=None)
    stock = serializers.IntegerField(source="product.stock", default=0)
    image = serializers.FileField(source="product.image", default=None, read_only=True)
    category_name = serializers.CharField(source="product.category.name", default=None)
    category_icon = serializers.CharField(source="product.category.icon", default="box-seam")
    quantity = serializers.IntegerField()
    line_total = serializers.DecimalField(max_digits=10, decimal_places=2)
    problem = serializers.CharField()


class PlaceOrderSerializer(serializers.Serializer):
    """Checkout form. Prices and the total are NOT taken from the browser."""

    items = CartItemSerializer(many=True, allow_empty=False, max_length=50)
    full_name = serializers.CharField(max_length=120)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=20)
    address = serializers.CharField(max_length=500)
    city = serializers.CharField(max_length=80)
    postcode = serializers.CharField(max_length=10)
    note = serializers.CharField(max_length=500, required=False, allow_blank=True)
    coupon = serializers.CharField(max_length=30, required=False, allow_blank=True)

    def validate_phone(self, value):
        """7 to 15 digits; spaces, dashes, brackets and a leading + are fine."""
        digits = re.sub(r"[\s\-()]", "", value)
        if not re.fullmatch(r"\+?\d{7,15}", digits):
            raise serializers.ValidationError("Enter a valid phone number.")
        return value.strip()

    def validate_postcode(self, value):
        """An Indian PIN code: 6 digits, not starting with 0 (e.g. "411001")."""
        code = re.sub(r"\s", "", value)
        if not re.fullmatch(r"[1-9]\d{5}", code):
            raise serializers.ValidationError("Enter a 6-digit PIN code.")
        return code

    def create(self, validated_data):
        """Hand over to the order rules in services.py."""
        items = validated_data.pop("items")
        coupon = validated_data.pop("coupon", "")
        return place_order(self.context["request"].user, items, validated_data, coupon_code=coupon)


class StatusChangeSerializer(serializers.Serializer):
    """Staff: the new status for an order."""

    status = serializers.ChoiceField(choices=OrderStatus.choices)


class TrackOrderSerializer(serializers.Serializer):
    """Public order tracking: the order number plus the email it was placed with."""

    number = serializers.CharField(max_length=12)
    email = serializers.EmailField()


class TrackedOrderSerializer(serializers.ModelSerializer):
    """What a visitor may see about a tracked order (no address or phone)."""

    status_label = serializers.CharField(source="get_status_display", read_only=True)
    items = serializers.SerializerMethodField()
    timeline = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ["number", "status", "status_label", "coupon_code", "discount", "total", "items", "timeline", "created_at", "updated_at"]

    def get_timeline(self, order):
        """The order's steps with dates (see services.order_timeline)."""
        return order_timeline(order)

    def get_items(self, order):
        """Just names and quantities."""
        return [{"product_name": i.product_name, "quantity": i.quantity} for i in order.items.all()]


class CouponSerializer(serializers.ModelSerializer):
    """Staff: a discount coupon."""

    kind_label = serializers.CharField(source="get_kind_display", read_only=True)

    class Meta:
        model = Coupon
        fields = [
            "id", "code", "description", "kind", "kind_label", "value", "min_order", "max_discount",
            "is_active", "valid_until", "usage_limit", "times_used", "created_at",
        ]
        read_only_fields = ["id", "times_used", "created_at"]

    def validate_code(self, value):
        """Letters, digits, - and _ only; unique whatever the letter case."""
        import re

        code = value.strip().upper()
        if not re.fullmatch(r"[A-Z0-9_-]{3,30}", code):
            raise serializers.ValidationError("Use 3-30 letters, digits, - or _ (no spaces).")
        others = Coupon.objects.filter(code=code)
        if self.instance:
            others = others.exclude(pk=self.instance.pk)
        if others.exists():
            raise serializers.ValidationError("A coupon with this code already exists.")
        return code

    def validate(self, attrs):
        """A percent coupon can't take off more than 100%."""
        kind = attrs.get("kind", getattr(self.instance, "kind", "percent"))
        value = attrs.get("value", getattr(self.instance, "value", None))
        if kind == "percent" and value is not None and value > 100:
            raise serializers.ValidationError({"value": "A percent coupon can be at most 100."})
        return attrs
