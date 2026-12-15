"""API views for custom print requests."""

from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from config.permissions import is_staff

from .models import CustomRequest, RequestKind, RequestStatus
from .serializers import CustomRequestSerializer, StaffUpdateSerializer
from .services import customer_answer, staff_update


class CustomRequestViewSet(
    mixins.CreateModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet
):
    """/api/requests/ - ask for a custom print and follow its quote.

    POST   /api/requests/               anyone (no login needed)
    GET    /api/requests/               your requests (staff: all, ?status=new, ?kind=restock)
    GET    /api/requests/<id>/          one request
    PATCH  /api/requests/<id>/          staff: status, quoted_price, reply
    POST   /api/requests/<id>/accept/   customer accepts the quote
    POST   /api/requests/<id>/decline/  customer declines the quote
    """

    serializer_class = CustomRequestSerializer

    def get_permissions(self):
        """Sending a request is open to everyone; the rest needs a login."""
        if self.action == "create":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_throttles(self):
        """Limit how often the public form can be sent (anti-spam)."""
        if self.action == "create":
            self.throttle_scope = "public_form"
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def get_queryset(self):
        """Staff see every request; a customer only their own."""
        requests = CustomRequest.objects.select_related("product")
        if not is_staff(self.request.user):
            requests = requests.filter(user=self.request.user)
        wanted_status = self.request.query_params.get("status")
        if wanted_status in RequestStatus.values:
            requests = requests.filter(status=wanted_status)
        wanted_kind = self.request.query_params.get("kind")
        if wanted_kind in RequestKind.values:
            requests = requests.filter(kind=wanted_kind)
        return requests

    def perform_create(self, serializer):
        """Link the request to the account when the sender is logged in."""
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(user=user)

    def partial_update(self, request, pk=None):
        """Staff only: quote, reject or complete a request."""
        if not is_staff(request.user):
            raise PermissionDenied("Only staff can change a request.")
        custom_request = self.get_object()
        change = StaffUpdateSerializer(data=request.data)
        change.is_valid(raise_exception=True)
        staff_update(custom_request, **change.validated_data)
        return Response(CustomRequestSerializer(custom_request).data)

    def answer(self, request, accept):
        """Shared code for accept/decline: only the request's own customer."""
        custom_request = self.get_object()
        if custom_request.user_id != request.user.id:
            raise PermissionDenied("Only the customer who asked can answer the quote.")
        customer_answer(custom_request, accept)
        return Response(CustomRequestSerializer(custom_request).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"])
    def accept(self, request, pk=None):
        """The customer says yes to the quote."""
        return self.answer(request, accept=True)

    @action(detail=True, methods=["post"])
    def decline(self, request, pk=None):
        """The customer says no to the quote."""
        return self.answer(request, accept=False)
