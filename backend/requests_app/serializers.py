"""Serializers for the custom requests API."""

from rest_framework import serializers

from .models import CustomRequest, RequestStatus


class CustomRequestSerializer(serializers.ModelSerializer):
    """A custom request as JSON. Customers send the first block of fields."""

    status_label = serializers.CharField(source="get_status_display", read_only=True)
    material_label = serializers.CharField(source="get_material_display", read_only=True)

    class Meta:
        model = CustomRequest
        fields = [
            "id", "name", "email", "phone", "title", "description", "material",
            "material_label", "quantity", "model_link",
            "status", "status_label", "quoted_price", "reply", "created_at", "updated_at",
        ]
        # Only staff decide these, through StaffUpdateSerializer.
        read_only_fields = ["id", "status", "quoted_price", "reply", "created_at", "updated_at"]


class StaffUpdateSerializer(serializers.Serializer):
    """Staff: new status, quote price and/or a message to the customer."""

    status = serializers.ChoiceField(choices=RequestStatus.choices, required=False)
    quoted_price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, min_value=0)
    reply = serializers.CharField(max_length=2000, required=False, allow_blank=True)
