"""API views for content: store settings and FAQ."""

from rest_framework import generics, viewsets

from config.permissions import IsStaffOrReadOnly, is_staff

from .models import Faq, StoreSettings
from .serializers import FaqSerializer, StoreSettingsSerializer


class StoreSettingsView(generics.RetrieveUpdateAPIView):
    """GET (anyone) / PATCH (staff) /api/content/settings/."""

    serializer_class = StoreSettingsSerializer
    permission_classes = [IsStaffOrReadOnly]
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        """There is only one settings row."""
        return StoreSettings.load()


class FaqViewSet(viewsets.ModelViewSet):
    """/api/content/faqs/ - everyone reads published entries; staff manage all."""

    serializer_class = FaqSerializer
    permission_classes = [IsStaffOrReadOnly]

    def get_queryset(self):
        """Visitors and customers only get published entries."""
        faqs = Faq.objects.all()
        if not is_staff(self.request.user):
            faqs = faqs.filter(is_published=True)
        return faqs
