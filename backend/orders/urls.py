"""URL routes for the orders API (mounted at /api/orders/)."""

from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

app_name = "orders"

router = SimpleRouter()
router.register("", views.OrderViewSet, basename="order")

urlpatterns = [
    # Before the router, so "track" is not read as an order id.
    path("track/", views.TrackOrderView.as_view(), name="track"),
    *router.urls,
]
