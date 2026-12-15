"""Serializers for the custom requests API."""

from rest_framework import serializers

from .models import STAFF_NEXT_STATUSES, CustomRequest, RequestStatus


class CustomRequestSerializer(serializers.ModelSerializer):
    """A custom request as JSON. Customers send the first block of fields."""

    status_label = serializers.CharField(source="get_status_display", read_only=True)
    material_label = serializers.CharField(source="get_material_display", read_only=True)
    next_statuses = serializers.SerializerMethodField()

    class Meta:
        model = CustomRequest
        fields = [
            "id", "name", "email", "phone", "title", "description", "material",
            "material_label", "quantity", "model_link",
            "status", "status_label", "next_statuses", "quoted_price", "reply", "created_at", "updated_at",
        ]
        # Only staff decide these, through StaffUpdateSerializer.
        read_only_fields = ["id", "status", "quoted_price", "reply", "created_at", "updated_at"]

    def get_next_statuses(self, custom_request):
        """The steps staff may take next (the admin page shows them as buttons)."""
        allowed = [s for s in RequestStatus if s in STAFF_NEXT_STATUSES[custom_request.status]]
        return [{"value": s.value, "label": s.label} for s in allowed]


class StaffUpdateSerializer(serializers.Serializer):
    """Staff: new status, quote price and/or a message to the customer."""

    status = serializers.ChoiceField(choices=RequestStatus.choices, required=False)
    quoted_price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, min_value=0)
    reply = serializers.CharField(max_length=2000, required=False, allow_blank=True)
