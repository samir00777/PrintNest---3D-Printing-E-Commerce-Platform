"""API views for orders and coupons."""

from decimal import Decimal

from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from config.permissions import is_staff

from .coupons import check_coupon
from .models import Coupon, Order, OrderStatus
from .serializers import (
    CartLineSerializer,
    CartPreviewSerializer,
    CouponSerializer,
    OrderSerializer,
    PlaceOrderSerializer,
    StatusChangeSerializer,
    TrackedOrderSerializer,
    TrackOrderSerializer,
)
from .services import PAYMENT_NOTE, cart_total, change_status, delivery_fee, order_total, price_cart


class OrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """/api/orders/ - customers see and place their own orders; staff see all.

    GET    /api/orders/             list (?status=pending to filter)
    POST   /api/orders/             place an order (customers)
    GET    /api/orders/<id>/        one order
    PATCH  /api/orders/<id>/        staff: {"status": "..."}
    POST   /api/orders/<id>/cancel/ cancel (customer: only while pending)
    """

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Staff get every order; a customer only their own."""
        orders = Order.objects.select_related("user").prefetch_related("items", "history")
        if not is_staff(self.request.user):
            orders = orders.filter(user=self.request.user)
        wanted_status = self.request.query_params.get("status")
        if wanted_status in OrderStatus.values:
            orders = orders.filter(status=wanted_status)
        return orders

    def create(self, request):
        """Place an order from the cart and answer with the saved order."""
        checkout = PlaceOrderSerializer(data=request.data, context={"request": request})
        checkout.is_valid(raise_exception=True)
        order = checkout.save()
        order = self.get_queryset().get(pk=order.pk)  # reload with its items
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, pk=None):
        """Staff only: move the order to its next status."""
        if not is_staff(request.user):
            raise PermissionDenied("Only staff can change an order's status.")
        order = self.get_object()
        change = StatusChangeSerializer(data=request.data)
        change.is_valid(raise_exception=True)
        change_status(order, change.validated_data["status"])
        return Response(OrderSerializer(self.get_object()).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        """Cancel an order. Customers can only cancel before it is confirmed."""
        order = self.get_object()
        if not is_staff(request.user) and order.status != OrderStatus.PENDING:
            raise ValidationError({"status": ["This order is already being made. Contact us to cancel it."]})
        change_status(order, OrderStatus.CANCELLED)
        return Response(OrderSerializer(self.get_object()).data)


class TrackOrderView(APIView):
    """POST /api/orders/track/ - {number, email} gives the order's status.

    Public (no login). The email must match, so a guessed number alone
    shows nothing.
    """

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "public_form"

    def post(self, request):
        """Find the order or answer 404 with one message for every miss."""
        query = TrackOrderSerializer(data=request.data)
        query.is_valid(raise_exception=True)
        order = (
            Order.objects.prefetch_related("items", "history")
            .filter(
                number__iexact=query.validated_data["number"].strip(),
                email__iexact=query.validated_data["email"],
            )
            .first()
        )
        if order is None:
            return Response(
                {"detail": "No order matches that number and email."}, status=status.HTTP_404_NOT_FOUND
            )
        return Response(TrackedOrderSerializer(order).data)


class CartPreviewView(APIView):
    """POST /api/orders/preview/ - price a cart without ordering.

    The browser only keeps product ids and quantities; Django sends back
    the names, current prices, line totals, the total and any stock
    problems, so the cart page never works out money itself.
    """

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        """Answer {"lines", "subtotal", "delivery_fee", "discount", "coupon", "coupon_error", "total", ...}.

        A coupon that can't be used is not an error here: the cart shows
        `coupon_error` and the price without it.
        """
        cart = CartPreviewSerializer(data=request.data)
        cart.is_valid(raise_exception=True)
        lines = price_cart(cart.validated_data["items"])
        subtotal = cart_total(lines)
        discount, coupon_info, coupon_error = Decimal("0"), None, ""
        code = cart.validated_data.get("coupon", "").strip()
        if code and lines:
            try:
                coupon, discount = check_coupon(code, subtotal)
                coupon_info = {"code": coupon.code, "description": coupon.description}
            except ValidationError as error:
                coupon_error = error.detail["coupon"][0]
        return Response(
            {
                "lines": CartLineSerializer(lines, many=True, context={"request": request}).data,
                "subtotal": f"{subtotal:.2f}",
                "delivery_fee": f"{delivery_fee(lines):.2f}",
                "discount": f"{discount:.2f}",
                "coupon": coupon_info,
                "coupon_error": coupon_error,
                "total": f"{order_total(lines) - discount:.2f}",
                "payment_note": PAYMENT_NOTE,
                "can_order": bool(lines) and not any(line.problem for line in lines),
            }
        )


class CouponViewSet(viewsets.ModelViewSet):
    """/api/orders/coupons/ - staff only: add, edit, switch off and delete coupons."""

    serializer_class = CouponSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = Coupon.objects.all()
