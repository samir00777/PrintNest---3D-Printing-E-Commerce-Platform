"""Staff dashboard numbers, worked out by Django from all the apps."""

from django.db.models import Count, Sum
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product, WishlistItem
from orders.models import Order, OrderStatus
from requests_app.models import CustomRequest, RequestKind, RequestStatus


def count_by_status(queryset, choices):
    """Return {status: count} with every status present (0 when none)."""
    counts = dict(queryset.values_list("status").annotate(total=Count("id")))
    return {value: counts.get(value, 0) for value in choices.values}


class DashboardSummaryView(APIView):
    """GET /api/dashboard/ - shop numbers for the staff dashboard (staff only)."""

    permission_classes = [IsAdminUser]

    def get(self, request):
        """Count products, orders and custom requests, add up sales, list most-wished products."""
        orders = count_by_status(Order.objects.all(), OrderStatus)
        requests = count_by_status(CustomRequest.objects.all(), RequestStatus)
        # The 5 products most customers saved: a hint what to print more of.
        most_wished = (
            WishlistItem.objects.values("product__id", "product__name", "product__stock")
            .annotate(saves=Count("id"))
            .order_by("-saves", "product__name")[:5]
        )
        sales = Order.objects.exclude(status=OrderStatus.CANCELLED).aggregate(total=Sum("total"))["total"]
        return Response(
            {
                "products": {
                    "shown": Product.objects.filter(is_active=True).count(),
                    "hidden": Product.objects.filter(is_active=False).count(),
                    "out_of_stock": Product.objects.filter(is_active=True, stock=0).count(),
                },
                "orders": {
                    "to_handle": orders["pending"] + orders["confirmed"] + orders["printing"],
                    "by_status": orders,
                    "sales_total": f"{sales or 0:.2f}",
                },
                "custom_requests": {
                    "new": requests["new"],
                    "waiting_for_customer": requests["quoted"],
                    "accepted": requests["accepted"],
                    "open_restock": CustomRequest.objects.filter(
                        kind=RequestKind.RESTOCK, status=RequestStatus.NEW
                    ).count(),
                },
                "most_wished": [
                    {"id": row["product__id"], "name": row["product__name"], "stock": row["product__stock"], "saves": row["saves"]}
                    for row in most_wished
                ],
            }
        )
