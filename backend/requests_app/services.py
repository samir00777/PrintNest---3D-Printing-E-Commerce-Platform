"""Business rules for custom requests: quoting, rejecting and answering quotes."""

from rest_framework.exceptions import ValidationError

from .models import STAFF_NEXT_STATUSES, RequestStatus


def staff_update(custom_request, status=None, quoted_price=None, reply=None):
    """Staff change a request: send a quote, reject it or mark it completed.

    Leave out status (or send the current one) to only change the reply.
    The price is only saved together with status "quoted" (sending a new
    quote again while one is open is allowed).

    Raises:
        ValidationError: for a step that isn't allowed, or a quote without a price.
    """
    is_new_quote = status == RequestStatus.QUOTED
    changes_status = status is not None and (status != custom_request.status or is_new_quote)
    if changes_status:
        if status not in STAFF_NEXT_STATUSES[custom_request.status]:
            old_label = RequestStatus(custom_request.status).label
            new_label = RequestStatus(status).label
            raise ValidationError({"status": [f"A request can't go from {old_label} to {new_label}."]})
        if is_new_quote:
            if quoted_price is None or quoted_price <= 0:
                raise ValidationError({"quoted_price": ["Enter a price above 0 to send a quote."]})
            custom_request.quoted_price = quoted_price
        custom_request.status = status
    if reply is not None:
        custom_request.reply = reply
    custom_request.save()
    return custom_request


def customer_answer(custom_request, accept):
    """The customer accepts or declines the quote they were sent.

    Raises:
        ValidationError: if there is no open quote to answer.
    """
    if custom_request.status != RequestStatus.QUOTED:
        raise ValidationError({"status": ["There is no open quote to answer."]})
    custom_request.status = RequestStatus.ACCEPTED if accept else RequestStatus.DECLINED
    custom_request.save(update_fields=["status", "updated_at"])
    return custom_request
