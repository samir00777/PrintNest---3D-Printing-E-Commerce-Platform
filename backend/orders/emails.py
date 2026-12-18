"""Emails to customers about their orders (plain text, sent after saving)."""

import logging

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction

from content.models import StoreSettings

from .models import OrderStatus

logger = logging.getLogger(__name__)

# What each status means for the customer, in one line.
STATUS_MESSAGES = {
    OrderStatus.CONFIRMED: "We have confirmed your order and will start printing soon.",
    OrderStatus.PRINTING: "Your items are on our 3D printers now.",
    OrderStatus.SHIPPED: "Your order is on its way to you.",
    OrderStatus.DELIVERED: "Your order has been delivered. Enjoy! You can now review the products in My reviews.",
    OrderStatus.CANCELLED: "Your order has been cancelled. If you did not ask for this, please contact us.",
}


def send_to_customer(subject, body, email):
    """Send one email once the database change is saved; a mail problem never breaks the order."""

    def send():
        try:
            send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [email])
        except Exception:  # noqa: BLE001 - mail server down: log it, the order is saved anyway
            logger.exception("Could not send the email %r to %s", subject, email)

    transaction.on_commit(send)


def signature():
    """The end of every email: store name and support address."""
    store = StoreSettings.load()
    contact = f"\nQuestions? Reply to {store.support_email}." if store.support_email else ""
    return f"\nThank you for shopping with {store.store_name}.{contact}\n"


def track_link(order):
    """Link to the order tracking page."""
    return f"{settings.FRONTEND_URL}/#/track-order?number={order.number}"


def order_placed(order):
    """Email the order confirmation with the items and the total."""
    lines = "\n".join(f"  {item.quantity} x {item.product_name}  Rs. {item.line_total}" for item in order.items.all())
    body = (
        f"Hello {order.full_name},\n\n"
        f"We got your order {order.number}.\n\n{lines}\n\n"
        + (f"Coupon {order.coupon_code}: - Rs. {order.discount}\n" if order.discount else "")
        + f"Total: Rs. {order.total} (pay on delivery: cash or UPI)\n"
        f"Delivery to: {order.address}, {order.city} {order.postcode}\n\n"
        f"Follow your order: {track_link(order)}\n" + signature()
    )
    send_to_customer(f"Order {order.number} received", body, order.email)


def status_changed(order):
    """Email the customer when their order moves to a new status."""
    message = STATUS_MESSAGES.get(order.status)
    if not message:
        return
    body = (
        f"Hello {order.full_name},\n\n"
        f"Order {order.number}: {order.get_status_display()}.\n{message}\n\n"
        f"Follow your order: {track_link(order)}\n" + signature()
    )
    send_to_customer(f"Order {order.number}: {order.get_status_display()}", body, order.email)
