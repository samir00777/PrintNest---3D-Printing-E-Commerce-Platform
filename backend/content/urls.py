"""URL routes for the content API (mounted at /api/content/)."""

from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

app_name = "content"

router = SimpleRouter()
router.register("faqs", views.FaqViewSet, basename="faq")
router.register("pages", views.PageViewSet, basename="page")

urlpatterns = [
    path("settings/", views.StoreSettingsView.as_view(), name="settings"),
    *router.urls,
]
