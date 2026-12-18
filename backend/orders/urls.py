"""URL routes for the orders API (mounted at /api/orders/)."""

from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

app_name = "orders"

router = SimpleRouter()
# "coupons" first, so it is not read as an order id.
router.register("coupons", views.CouponViewSet, basename="coupon")
router.register("", views.OrderViewSet, basename="order")

urlpatterns = [
    # Before the router, so "track" and "preview" are not read as an order id.
    path("track/", views.TrackOrderView.as_view(), name="track"),
    path("preview/", views.CartPreviewView.as_view(), name="preview"),
    *router.urls,
]
