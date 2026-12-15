"""Serializers for the custom requests API."""

from rest_framework import serializers

from catalog.models import Product

from .models import STAFF_NEXT_STATUSES, CustomRequest, RequestKind, RequestStatus


class CustomRequestSerializer(serializers.ModelSerializer):
    """A custom request as JSON. Customers send the first block of fields."""

    status_label = serializers.CharField(source="get_status_display", read_only=True)
    material_label = serializers.CharField(source="get_material_display", read_only=True)
    kind_label = serializers.CharField(source="get_kind_display", read_only=True)
    next_statuses = serializers.SerializerMethodField()
    product = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(is_active=True), required=False, allow_null=True
    )
    product_name = serializers.CharField(source="product.name", read_only=True, default=None)

    class Meta:
        model = CustomRequest
        fields = [
            "id", "kind", "kind_label", "product", "product_name",
            "name", "email", "phone", "title", "description", "material",
            "material_label", "quantity", "model_link",
            "status", "status_label", "next_statuses", "quoted_price", "reply", "created_at", "updated_at",
        ]
        # Only staff decide these, through StaffUpdateSerializer.
        read_only_fields = ["id", "status", "quoted_price", "reply", "created_at", "updated_at"]

    def validate(self, data):
        """A sold-out request must name the product; other kinds need a description instead."""
        kind = data.get("kind", RequestKind.CUSTOM)
        if kind == RequestKind.RESTOCK and not data.get("product"):
            raise serializers.ValidationError({"product": "Choose the sold-out product you want."})
        if kind != RequestKind.RESTOCK:
            data["product"] = None
            if not data.get("description", "").strip():
                raise serializers.ValidationError({"description": "Tell us a bit more: size, colour, what it is for."})
        return data

    def get_next_statuses(self, custom_request):
        """The steps staff may take next (the admin page shows them as buttons)."""
        allowed = [s for s in RequestStatus if s in STAFF_NEXT_STATUSES[custom_request.status]]
        return [{"value": s.value, "label": s.label} for s in allowed]


class StaffUpdateSerializer(serializers.Serializer):
    """Staff: new status, quote price and/or a message to the customer."""

    status = serializers.ChoiceField(choices=RequestStatus.choices, required=False)
    quoted_price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, min_value=0)
    reply = serializers.CharField(max_length=2000, required=False, allow_blank=True)
