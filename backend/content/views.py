"""API views for content: store settings, FAQ and text pages."""

from rest_framework import generics, mixins, viewsets

from config.permissions import IsStaffOrReadOnly, is_staff

from .models import Faq, Page, StoreSettings
from .serializers import FaqSerializer, PageLinkSerializer, PageSerializer, StoreSettingsSerializer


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


class PageViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """/api/content/pages/ - the policy pages.

    GET   /api/content/pages/          links for the footer (staff get every page in full)
    GET   /api/content/pages/<slug>/   one page
    PATCH /api/content/pages/<slug>/   staff: change the title, text or "published"
    """

    permission_classes = [IsStaffOrReadOnly]
    lookup_field = "slug"
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        """Visitors only get published pages."""
        pages = Page.objects.all()
        if not is_staff(self.request.user):
            pages = pages.filter(is_published=True)
        return pages

    def get_serializer_class(self):
        """The list is only links for visitors; staff get full pages to edit."""
        if self.action == "list" and not is_staff(self.request.user):
            return PageLinkSerializer
        return PageSerializer
