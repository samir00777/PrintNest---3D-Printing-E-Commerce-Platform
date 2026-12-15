"""Tests for the custom requests API and its quote rules."""

from config.test_utils import ApiTestCase, client_for, make_user

from .models import CustomRequest, RequestStatus

REQUESTS = "/api/requests/"

FORM = {
    "name": "Ana Rao",
    "email": "ana@example.com",
    "title": "Phone stand",
    "description": "10 cm tall, black.",
    "material": "PETG",
    "quantity": 2,
}


class CustomRequestTests(ApiTestCase):
    """Sending, listing, quoting and answering custom requests."""

    def setUp(self):
        """A customer, another customer and staff."""
        super().setUp()
        self.ana = make_user("ana@example.com")
        self.customer = client_for(self.ana)
        self.other = client_for(make_user("ravi@example.com"))
        self.staff = client_for(make_user("boss@example.com", staff=True))

    def url(self, request_id, extra=""):
        """URL of one request (optionally an action like "accept/")."""
        return f"{REQUESTS}{request_id}/{extra}"

    def send(self, client=None, **changes):
        """Send the request form and return the response."""
        return (client or self.customer).post(REQUESTS, {**FORM, **changes}, format="json")

    def test_visitor_can_send_a_request(self):
        """No login needed; it starts as "new" without an account."""
        response = self.send(client=self.client)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], "new")
        self.assertIsNone(CustomRequest.objects.get().user)

    def test_logged_in_request_is_linked_to_the_account(self):
        """It shows in the customer's own list, not in someone else's."""
        self.send()
        self.assertEqual(CustomRequest.objects.get().user, self.ana)
        self.assertEqual(len(self.customer.get(REQUESTS).data), 1)
        self.assertEqual(self.other.get(REQUESTS).data, [])

    def test_customer_cannot_set_status_or_price(self):
        """status, quoted_price and reply in the form are ignored."""
        response = self.send(status="accepted", quoted_price="1.00", reply="free!")
        self.assertEqual(response.data["status"], "new")
        self.assertIsNone(response.data["quoted_price"])
        self.assertEqual(response.data["reply"], "")

    def test_bad_forms_are_refused(self):
        """Missing title, 0 or too many pieces, bad link, unknown material."""
        cases = [
            ({"title": ""}, "title"),
            ({"quantity": 0}, "quantity"),
            ({"quantity": 5000}, "quantity"),
            ({"model_link": "not a link"}, "model_link"),
            ({"material": "GOLD"}, "material"),
        ]
        for changes, field in cases:
            with self.subTest(field=field):
                response = self.send(**changes)
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)

    def test_list_needs_login(self):
        """Visitors can send but not list."""
        self.assertEqual(self.client.get(REQUESTS).status_code, 401)

    def test_full_quote_flow(self):
        """new -> quoted (with price) -> accepted -> completed."""
        request_id = self.send().data["id"]

        no_price = self.staff.patch(self.url(request_id), {"status": "quoted"}, format="json")
        self.assertEqual(no_price.status_code, 400)
        self.assertIn("quoted_price", no_price.data)

        quoted = self.staff.patch(
            self.url(request_id), {"status": "quoted", "quoted_price": "450.00", "reply": "Ready in 3 days."}, format="json"
        )
        self.assertEqual(quoted.status_code, 200)
        self.assertEqual(quoted.data["status_label"], "Quoted")
        self.assertEqual([s["value"] for s in quoted.data["next_statuses"]], ["quoted", "rejected"])
        self.assertEqual(self.customer.get(self.url(request_id)).data["reply"], "Ready in 3 days.")

        self.assertEqual(self.customer.post(self.url(request_id, "accept/")).data["status"], "accepted")
        done = self.staff.patch(self.url(request_id), {"status": "completed"}, format="json")
        self.assertEqual(done.data["status"], RequestStatus.COMPLETED)

    def test_customer_can_decline_a_quote(self):
        """Declining closes the request."""
        request_id = self.send().data["id"]
        self.staff.patch(self.url(request_id), {"status": "quoted", "quoted_price": "99"}, format="json")
        self.assertEqual(self.customer.post(self.url(request_id, "decline/")).data["status"], "declined")
        again = self.staff.patch(self.url(request_id), {"status": "quoted", "quoted_price": "80"}, format="json")
        self.assertEqual(again.status_code, 400)

    def test_cannot_accept_without_a_quote(self):
        """Accepting a "new" request is refused."""
        request_id = self.send().data["id"]
        self.assertEqual(self.customer.post(self.url(request_id, "accept/")).status_code, 400)

    def test_only_the_owner_can_answer_and_only_staff_can_quote(self):
        """Other customers get 404; customers can't PATCH; staff can't accept for them."""
        request_id = self.send().data["id"]
        self.assertEqual(self.other.get(self.url(request_id)).status_code, 404)
        self.assertEqual(self.customer.patch(self.url(request_id), {"status": "quoted"}, format="json").status_code, 403)
        self.staff.patch(self.url(request_id), {"status": "quoted", "quoted_price": "10"}, format="json")
        self.assertEqual(self.other.post(self.url(request_id, "accept/")).status_code, 404)
        self.assertEqual(self.staff.post(self.url(request_id, "accept/")).status_code, 403)

    def test_staff_cannot_skip_steps(self):
        """new -> completed is not allowed; a reply alone is fine."""
        request_id = self.send().data["id"]
        self.assertEqual(self.staff.patch(self.url(request_id), {"status": "completed"}, format="json").status_code, 400)
        reply_only = self.staff.patch(self.url(request_id), {"reply": "Looking at it."}, format="json")
        self.assertEqual(reply_only.status_code, 200)
        self.assertEqual(reply_only.data["status"], "new")

    def test_staff_list_can_filter_by_status(self):
        """?status=new shows only new requests."""
        self.send()
        self.send(client=self.client)
        self.assertEqual(len(self.staff.get(REQUESTS, {"status": "new"}).data), 2)
        self.assertEqual(len(self.staff.get(REQUESTS, {"status": "quoted"}).data), 0)
