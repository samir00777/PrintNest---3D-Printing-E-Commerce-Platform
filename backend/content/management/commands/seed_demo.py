"""`python manage.py seed_demo` - fill an empty shop with demo products and FAQ.

Safe to run again: it only adds what is missing and never changes or
deletes your own data. It does not create user accounts (use
`python manage.py createsuperuser` for a staff login).
"""

from django.core.management.base import BaseCommand

from catalog.models import Product
from content.models import Faq, StoreSettings

DEMO_PRODUCTS = [
    {"sku": "PN-DEMO-001", "name": "Benchy boat", "material": "PLA", "price": "299.00", "stock": 24,
     "description": "The classic test print: a small tug boat, 6 cm long."},
    {"sku": "PN-DEMO-002", "name": "Spiral vase", "material": "PETG", "price": "899.00", "stock": 8,
     "description": "Watertight twisted vase, 20 cm tall."},
    {"sku": "PN-DEMO-003", "name": "Cable clip set", "material": "TPU", "price": "149.00", "stock": 0,
     "description": "Six flexible clips that keep desk cables tidy."},
    {"sku": "PN-DEMO-004", "name": "Phone stand", "material": "PLA", "price": "349.00", "stock": 15,
     "description": "Fits phones up to 9 mm thick, in portrait or landscape."},
]

DEMO_FAQS = [
    ("How long does delivery take?", "Ready-made prints ship in 2-3 working days. Custom prints depend on the quote."),
    ("Which materials do you print with?", "PLA, PETG, ABS, flexible TPU and resin."),
    ("Can I print my own design?", "Yes. Send a custom print request with a link to your 3D model and we will reply with a price."),
    ("How do I track my order?", "Open Track order and enter your order number and the email you ordered with."),
]


class Command(BaseCommand):
    """Add demo products, FAQ entries and the settings row if they are missing."""

    help = "Add demo products and FAQ entries (only the missing ones)."

    def handle(self, *args, **options):
        """Create what is missing and say how many were added."""
        StoreSettings.load()

        new_products = 0
        for data in DEMO_PRODUCTS:
            _product, created = Product.objects.get_or_create(sku=data["sku"], defaults=data)
            new_products += created

        new_faqs = 0
        for position, (question, answer) in enumerate(DEMO_FAQS, start=1):
            _faq, created = Faq.objects.get_or_create(
                question=question, defaults={"answer": answer, "position": position}
            )
            new_faqs += created

        self.stdout.write(self.style.SUCCESS(f"Added {new_products} products and {new_faqs} FAQ entries."))
