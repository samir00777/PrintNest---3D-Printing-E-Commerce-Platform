"""Tests for the orders API and its business rules."""

from decimal import Decimal

from catalog.models import Product
from config.test_utils import ApiTestCase, client_for, make_user

from .models import Order, OrderStatus

ORDERS = "/api/orders/"
TRACK = "/api/orders/track/"
PREVIEW = "/api/orders/preview/"

DELIVERY = {
    "full_name": "Ana Rao",
    "email": "ana@example.com",
    "phone": "+91 98765 43210",
    "address": "12 MG Road",
    "city": "Pune",
    "postcode": "411001",
}


class OrderTestCase(ApiTestCase):
    """Two products, a customer, another customer and staff."""

    def setUp(self):
        """Create the shared test data."""
        super().setUp()
        self.vase = Product.objects.create(name="Spiral vase", sku="PN-001", price="899.00", stock=5)
        self.clip = Product.objects.create(name="Cable clip", sku="PN-002", price="149.50", stock=10)
        self.ana = make_user("ana@example.com")
        self.customer = client_for(self.ana)
        self.other = client_for(make_user("ravi@example.com"))
        self.staff = client_for(make_user("boss@example.com", staff=True))

    def place(self, items, client=None, **changes):
        """Send a checkout request."""
        body = {**DELIVERY, **changes, "items": items}
        return (client or self.customer).post(ORDERS, body, format="json")

    def url(self, order_id, extra=""):
        """URL of one order (optionally an action like "cancel/")."""
        return f"{ORDERS}{order_id}/{extra}"


class PlaceOrderTests(OrderTestCase):
    """POST /api/orders/."""

    def test_server_works_out_total_and_takes_stock(self):
        """The total comes from database prices; stock goes down."""
        response = self.place([{"product": self.vase.pk, "quantity": 2}, {"product": self.clip.pk, "quantity": 3}])
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Decimal(response.data["total"]), Decimal("2246.50"))
        self.assertTrue(response.data["number"].startswith("PN-"))
        self.assertEqual(response.data["status"], "pending")
        self.assertEqual(len(response.data["items"]), 2)
        self.vase.refresh_from_db()
        self.clip.refresh_from_db()
        self.assertEqual((self.vase.stock, self.clip.stock), (3, 7))

    def test_prices_sent_by_the_browser_are_ignored(self):
        """A fake price or total in the body changes nothing."""
        body = [{"product": self.vase.pk, "quantity": 1, "unit_price": "1.00"}]
        response = self.place(body, total="1.00")
        self.assertEqual(Decimal(response.data["total"]), Decimal("899.00"))

    def test_same_product_twice_is_one_line(self):
        """Duplicate cart lines are added together."""
        response = self.place([{"product": self.clip.pk, "quantity": 1}, {"product": self.clip.pk, "quantity": 2}])
        self.assertEqual(response.data["items"][0]["quantity"], 3)

    def test_not_enough_stock_saves_nothing(self):
        """Too many of one item: 400, no order, no stock change."""
        response = self.place([{"product": self.clip.pk, "quantity": 1}, {"product": self.vase.pk, "quantity": 6}])
        self.assertEqual(response.status_code, 400)
        self.assertIn("Only 5 left of Spiral vase.", response.data["items"])
        self.assertEqual(Order.objects.count(), 0)
        self.clip.refresh_from_db()
        self.assertEqual(self.clip.stock, 10)

    def test_hidden_or_unknown_products_are_refused(self):
        """A switched-off product or a made-up id can't be ordered."""
        self.vase.is_active = False
        self.vase.save()
        for product_id in (self.vase.pk, 9999):
            with self.subTest(product=product_id):
                response = self.place([{"product": product_id, "quantity": 1}])
                self.assertEqual(response.status_code, 400)

    def test_bad_checkout_forms_are_refused(self):
        """Empty cart, zero quantity, bad phone, bad postcode, missing name."""
        good_item = [{"product": self.clip.pk, "quantity": 1}]
        cases = [
            ([], {}, "items"),
            ([{"product": self.clip.pk, "quantity": 0}], {}, "items"),
            (good_item, {"phone": "12ab"}, "phone"),
            (good_item, {"postcode": "!!"}, "postcode"),
            (good_item, {"postcode": "12345"}, "postcode"),
            (good_item, {"postcode": "011001"}, "postcode"),
            (good_item, {"full_name": ""}, "full_name"),
        ]
        for items, changes, field in cases:
            with self.subTest(field=field, changes=changes):
                response = self.place(items, **changes)
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)

    def test_placing_an_order_needs_login(self):
        """Visitors must log in first."""
        response = self.client.post(ORDERS, {**DELIVERY, "items": [{"product": 1, "quantity": 1}]}, format="json")
        self.assertEqual(response.status_code, 401)


class OrderAccessTests(OrderTestCase):
    """Who can see and change which orders."""

    def setUp(self):
        """Ana has one order."""
        super().setUp()
        self.order_id = self.place([{"product": self.vase.pk, "quantity": 1}]).data["id"]

    def test_customers_only_see_their_own_orders(self):
        """Ana sees hers; Ravi sees none and gets 404 for hers."""
        self.assertEqual(len(self.customer.get(ORDERS).data), 1)
        self.assertEqual(self.other.get(ORDERS).data, [])
        self.assertEqual(self.other.get(self.url(self.order_id)).status_code, 404)

    def test_staff_see_all_orders_and_can_filter(self):
        """Staff list every order; ?status= filters."""
        self.place([{"product": self.clip.pk, "quantity": 1}], client=self.other)
        self.assertEqual(len(self.staff.get(ORDERS).data), 2)
        self.assertEqual(len(self.staff.get(ORDERS, {"status": "shipped"}).data), 0)

    def test_customer_cannot_change_status(self):
        """PATCH is staff-only."""
        response = self.customer.patch(self.url(self.order_id), {"status": "delivered"}, format="json")
        self.assertEqual(response.status_code, 403)

    def test_staff_move_order_through_allowed_steps_only(self):
        """pending -> confirmed works; confirmed -> delivered is refused."""
        ok = self.staff.patch(self.url(self.order_id), {"status": "confirmed"}, format="json")
        self.assertEqual(ok.status_code, 200)
        self.assertEqual([s["value"] for s in ok.data["next_statuses"]], ["printing", "cancelled"])
        jump = self.staff.patch(self.url(self.order_id), {"status": "delivered"}, format="json")
        self.assertEqual(jump.status_code, 400)
        self.assertIn("status", jump.data)

    def test_customer_cancels_pending_order_and_stock_comes_back(self):
        """Cancelling puts the items back in stock."""
        response = self.customer.post(self.url(self.order_id, "cancel/"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], OrderStatus.CANCELLED)
        self.vase.refresh_from_db()
        self.assertEqual(self.vase.stock, 5)

    def test_customer_cannot_cancel_after_confirmation(self):
        """Once confirmed, only staff can cancel."""
        self.staff.patch(self.url(self.order_id), {"status": "confirmed"}, format="json")
        self.assertEqual(self.customer.post(self.url(self.order_id, "cancel/")).status_code, 400)
        self.assertEqual(self.staff.post(self.url(self.order_id, "cancel/")).status_code, 200)

    def test_cancelled_order_cannot_be_cancelled_twice(self):
        """Stock must not come back twice."""
        self.customer.post(self.url(self.order_id, "cancel/"))
        self.assertEqual(self.customer.post(self.url(self.order_id, "cancel/")).status_code, 400)
        self.vase.refresh_from_db()
        self.assertEqual(self.vase.stock, 5)

    def test_deleting_a_product_keeps_old_orders(self):
        """The order keeps the product's name and price."""
        self.vase.delete()
        item = self.customer.get(self.url(self.order_id)).data["items"][0]
        self.assertIsNone(item["product"])
        self.assertEqual(item["product_name"], "Spiral vase")


class TrackOrderTests(OrderTestCase):
    """POST /api/orders/track/."""

    def setUp(self):
        """One order to track."""
        super().setUp()
        self.number = self.place([{"product": self.clip.pk, "quantity": 2}]).data["number"]

    def test_number_and_email_show_the_status(self):
        """Any letter case works; the answer has no address or phone."""
        response = self.client.post(TRACK, {"number": self.number.lower(), "email": "ANA@example.com"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status_label"], "Pending")
        self.assertEqual(response.data["items"], [{"product_name": "Cable clip", "quantity": 2}])
        self.assertNotIn("address", response.data)
        self.assertNotIn("phone", response.data)

    def test_wrong_email_or_number_is_404(self):
        """A right number with someone else's email shows nothing."""
        for body in ({"number": self.number, "email": "ravi@example.com"}, {"number": "PN-XXXXXXXX", "email": "ana@example.com"}):
            with self.subTest(body=body):
                self.assertEqual(self.client.post(TRACK, body, format="json").status_code, 404)

    def test_tracking_works_with_an_old_token(self):
        """A stale login token in the browser must not break tracking."""
        self.client.credentials(HTTP_AUTHORIZATION="Bearer expired.token.here")
        body = {"number": self.number, "email": "ana@example.com"}
        self.assertEqual(self.client.post(TRACK, body, format="json").status_code, 200)


class CartPreviewTests(OrderTestCase):
    """POST /api/orders/preview/ (Django prices the cart)."""

    def test_preview_prices_the_cart_without_ordering(self):
        """Lines and total come from the database; nothing is saved."""
        items = [{"product": self.vase.pk, "quantity": 2}, {"product": self.clip.pk, "quantity": 1}]
        response = self.client.post(PREVIEW, {"items": items}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total"], "1947.50")
        # Delivery is free for now and the customer pays on delivery.
        self.assertEqual((response.data["subtotal"], response.data["delivery_fee"]), ("1947.50", "0.00"))
        self.assertIn("Pay on delivery", response.data["payment_note"])
        self.assertTrue(response.data["can_order"])
        self.assertEqual(response.data["lines"][0]["product_name"], "Spiral vase")
        self.assertEqual(response.data["lines"][0]["line_total"], "1798.00")
        # Picture info for the cart: no photo and no category -> default icon.
        self.assertIsNone(response.data["lines"][0]["image"])
        self.assertEqual(response.data["lines"][0]["category_icon"], "box-seam")
        self.assertEqual(Order.objects.count(), 0)

    def test_preview_shows_problems_per_line(self):
        """Too many and unknown products are flagged; the cart can't be ordered."""
        items = [{"product": self.vase.pk, "quantity": 9}, {"product": 9999, "quantity": 1}]
        data = self.client.post(PREVIEW, {"items": items}, format="json").data
        self.assertFalse(data["can_order"])
        self.assertEqual(data["lines"][0]["problem"], "Only 5 left of Spiral vase.")
        self.assertIsNone(data["lines"][1]["product_name"])
        self.assertEqual(data["lines"][1]["problem"], "This product is not available any more.")
        self.assertEqual(data["total"], "8091.00")  # 9 x 899; unknown items add 0

    def test_empty_cart_cannot_be_ordered(self):
        """An empty cart is fine to show but not to order."""
        data = self.client.post(PREVIEW, {"items": []}, format="json").data
        self.assertEqual((data["lines"], data["total"], data["can_order"]), ([], "0.00", False))

    def test_bad_quantities_are_refused(self):
        """Quantity 0 is a 400."""
        response = self.client.post(PREVIEW, {"items": [{"product": self.vase.pk, "quantity": 0}]}, format="json")
        self.assertEqual(response.status_code, 400)


class TimelineAndEmailTests(OrderTestCase):
    """Every status change is saved for the timeline and emailed to the customer."""

    def place_and_send(self):
        """Place an order, running the after-save email step like a real request."""
        with self.captureOnCommitCallbacks(execute=True):
            response = self.place([{"product": self.vase.pk, "quantity": 1}])
        return response.data

    def move(self, order_id, new_status):
        """Staff move the order on (emails sent after saving)."""
        with self.captureOnCommitCallbacks(execute=True):
            return self.staff.patch(self.url(order_id), {"status": new_status}, format="json")

    def test_confirmation_email_and_first_step(self):
        """A new order is emailed with its number, items and total; step 1 is done."""
        from django.core import mail

        order = self.place_and_send()
        self.assertEqual(len(mail.outbox), 1)
        sent = mail.outbox[0]
        self.assertEqual(sent.to, ["ana@example.com"])
        self.assertIn(order["number"], sent.subject)
        self.assertIn("1 x Spiral vase", sent.body)
        self.assertIn("track-order?number=", sent.body)
        steps = order["timeline"]
        self.assertEqual([s["status"] for s in steps], ["pending", "confirmed", "printing", "shipped", "delivered"])
        self.assertEqual([s["done"] for s in steps], [True, False, False, False, False])
        self.assertIsNotNone(steps[0]["at"])

    def test_steps_fill_in_and_each_change_is_emailed(self):
        """confirmed -> printing: two more done steps and two more emails."""
        from django.core import mail

        order_id = self.place_and_send()["id"]
        self.move(order_id, "confirmed")
        steps = self.move(order_id, "printing").data["timeline"]
        self.assertEqual([s["done"] for s in steps], [True, True, True, False, False])
        self.assertEqual(len(mail.outbox), 3)
        self.assertIn("Printing", mail.outbox[-1].subject)
        # The public tracking page gets the same timeline.
        tracked = self.client.post(TRACK, {"number": Order.objects.get().number, "email": "ana@example.com"}, format="json")
        self.assertEqual([s["done"] for s in tracked.data["timeline"]], [True, True, True, False, False])

    def test_cancelled_order_ends_with_cancelled(self):
        """A cancelled order shows its done steps, then "Cancelled", and no future steps."""
        order_id = self.place_and_send()["id"]
        self.move(order_id, "confirmed")
        steps = self.move(order_id, "cancelled").data["timeline"]
        self.assertEqual([s["status"] for s in steps], ["pending", "confirmed", "cancelled"])

    def test_mail_problem_does_not_break_the_order(self):
        """If sending fails, the order is still placed."""
        from unittest import mock

        with mock.patch("orders.emails.send_mail", side_effect=OSError("mail server down")):
            with self.assertLogs("orders.emails", level="ERROR"):
                order = self.place_and_send()
        self.assertTrue(Order.objects.filter(pk=order["id"]).exists())


class CouponTests(OrderTestCase):
    """Coupons are checked by Django in the cart preview and again at checkout."""

    def setUp(self):
        """A 10% coupon (max 100, from 500) and a fixed Rs. 50 coupon used once already."""
        super().setUp()
        from .models import Coupon

        self.ten = Coupon.objects.create(code="welcome10", kind="percent", value=10, min_order=500, max_discount=100)
        self.fifty = Coupon.objects.create(code="FLAT50", kind="amount", value=50, usage_limit=2)
        self.fifty.times_used = 1
        self.fifty.save()

    def preview(self, items, coupon):
        """Price a cart with a coupon."""
        return self.client.post(PREVIEW, {"items": items, "coupon": coupon}, format="json").data

    def test_preview_applies_a_valid_coupon(self):
        """Code in any case; 10% of 899 = 89.90 off."""
        data = self.preview([{"product": self.vase.pk, "quantity": 1}], " Welcome10 ")
        self.assertEqual((data["discount"], data["total"], data["coupon_error"]), ("89.90", "809.10", ""))
        self.assertEqual(data["coupon"]["code"], "WELCOME10")

    def test_percent_cap_and_fixed_amount(self):
        """10% of 1798 is capped at 100; a fixed coupon never takes more than the items."""
        self.assertEqual(self.preview([{"product": self.vase.pk, "quantity": 2}], "WELCOME10")["discount"], "100.00")
        self.fifty.value = 1000
        self.fifty.save()
        self.assertEqual(self.preview([{"product": self.clip.pk, "quantity": 1}], "FLAT50")["discount"], "149.50")

    def test_preview_explains_why_a_coupon_does_not_work(self):
        """Unknown, too small an order, expired, used up: a reason and no discount."""
        from datetime import timedelta

        from django.utils import timezone

        clip = [{"product": self.clip.pk, "quantity": 1}]
        self.assertEqual(self.preview(clip, "NOPE")["coupon_error"], "This coupon code is not valid.")
        small = self.preview(clip, "WELCOME10")
        self.assertIn("at least Rs. 500", small["coupon_error"])
        self.assertEqual((small["discount"], small["total"]), ("0.00", "149.50"))
        self.ten.valid_until = timezone.now() - timedelta(days=1)
        self.ten.save()
        self.assertEqual(self.preview([{"product": self.vase.pk, "quantity": 1}], "WELCOME10")["coupon_error"], "This coupon has expired.")
        self.fifty.times_used = 2
        self.fifty.save()
        self.assertEqual(self.preview(clip, "FLAT50")["coupon_error"], "This coupon has been used up.")

    def test_checkout_saves_discount_and_counts_the_use(self):
        """The order keeps the code and discount; the coupon's last use is taken."""
        response = self.place([{"product": self.vase.pk, "quantity": 1}], coupon="flat50")
        self.assertEqual(response.status_code, 201)
        self.assertEqual((response.data["coupon_code"], response.data["discount"], response.data["total"]), ("FLAT50", "50.00", "849.00"))
        self.fifty.refresh_from_db()
        self.assertEqual(self.fifty.times_used, 2)
        # Used up now: checkout refuses it, and nothing is saved or taken from stock.
        again = self.place([{"product": self.vase.pk, "quantity": 1}], coupon="FLAT50")
        self.assertEqual(again.status_code, 400)
        self.assertIn("coupon", again.data)
        self.assertEqual(Order.objects.count(), 1)
        self.vase.refresh_from_db()
        self.assertEqual(self.vase.stock, 4)

    def test_only_staff_manage_coupons(self):
        """Customers get 403; staff add one (code saved in capitals, rules checked)."""
        body = {"code": "summer-20", "kind": "percent", "value": "20"}
        self.assertEqual(self.customer.post("/api/orders/coupons/", body, format="json").status_code, 403)
        made = self.staff.post("/api/orders/coupons/", body, format="json")
        self.assertEqual((made.status_code, made.data["code"]), (201, "SUMMER-20"))
        self.assertIn("value", self.staff.post("/api/orders/coupons/", {"code": "BIG", "kind": "percent", "value": "150"}, format="json").data)
        self.assertIn("code", self.staff.post("/api/orders/coupons/", {"code": "has space", "kind": "amount", "value": "5"}, format="json").data)


class InvoiceFieldTests(OrderTestCase):
    """Orders carry the amounts an invoice needs, worked out by Django."""

    def test_items_total_discount_delivery_add_up(self):
        """items_total - discount + delivery_fee = total."""
        from .models import Coupon

        Coupon.objects.create(code="FLAT50", kind="amount", value=50)
        data = self.place([{"product": self.vase.pk, "quantity": 2}], coupon="FLAT50").data
        self.assertEqual((data["items_total"], data["discount"], data["delivery_fee"], data["total"]), ("1798.00", "50.00", "0.00", "1748.00"))
