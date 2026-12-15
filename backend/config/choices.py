"""One endpoint with every drop-down list the frontend needs.

The lists are defined once, in the Django models; the frontend never
keeps its own copy, so adding a material in Python is enough.
"""

from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Material
from orders.models import OrderStatus
from catalog.views import SORT_LABELS
from requests_app.models import RequestKind, RequestStatus


def as_options(choices):
    """Turn Django choices into [{"value": ..., "label": ...}]."""
    return [{"value": value, "label": label} for value, label in choices.choices]


class ChoicesView(APIView):
    """GET /api/choices/ - materials, statuses, request types and shop sort orders."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        """Answer with all lists (public data)."""
        return Response(
            {
                "materials": as_options(Material),
                "order_statuses": as_options(OrderStatus),
                "request_statuses": as_options(RequestStatus),
                "request_kinds": as_options(RequestKind),
                "product_sorts": [{"value": value, "label": label} for value, label in SORT_LABELS.items()],
            }
        )
