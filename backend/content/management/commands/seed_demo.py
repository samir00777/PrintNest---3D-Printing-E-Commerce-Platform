"""`python manage.py seed_demo` - fill the shop with demo categories, products, photos and FAQ.

Safe to run again: it only adds what is missing and never changes or
deletes your own data (a product is matched by its SKU, a category by its
slug, and a photo is only added to a product that has none). Some demo
products have stock 0, so the shop shows "Sold out" items too. It does not
create user accounts (use `python manage.py createsuperuser` for a staff login).
"""

from pathlib import Path

from django.core.files import File
from django.core.management.base import BaseCommand

from catalog.models import Category, Product
from content.legal_pages import PAGES
from content.models import Faq, Page, StoreSettings
from orders.models import Coupon, CouponKind

# Real photos for the demo products: <SKU>.jpg, free stock photos.
# Who took each photo and its licence are listed in CREDITS.md next to them.
DEMO_PHOTOS = Path(__file__).resolve().parents[2] / "demo_photos"

# (slug, name, Bootstrap icon, short description)
DEMO_CATEGORIES = [
    ("laptop-stands", "Laptop stands", "laptop", "Raise your screen to eye level and keep your laptop cool."),
    ("phone-stands", "Phone & tablet stands", "phone", "For video calls, recipes and charging on the desk."),
    ("desk-organisers", "Desk organisers", "pencil", "Pen pots, cable clips and trays for a tidy desk."),
    ("toys", "Toys & fidgets", "puzzle", "Flexible animals, puzzles and fidget toys."),
    ("home-decor", "Home decor", "lamp", "Vases, lamps and wall art."),
    ("planters", "Planters", "flower1", "Pots for succulents, herbs and air plants."),
    ("gaming", "Gaming accessories", "controller", "Holders and stands for controllers and headsets."),
    ("gifts", "Keychains & gifts", "gift", "Small prints that make great gifts."),
]

# Product fields; "category" is a slug from DEMO_CATEGORIES. stock 0 = sold out.
DEMO_PRODUCTS = [
    # Laptop stands
    {"sku": "PN-LS-001", "category": "laptop-stands", "name": "Foldable laptop stand", "material": "PETG",
     "price": "1299.00", "stock": 12, "is_featured": True,
     "description": "Folds flat for your bag. Six height steps, fits 11-17 inch laptops."},
    {"sku": "PN-LS-002", "category": "laptop-stands", "name": "Vertical laptop dock", "material": "PLA",
     "price": "799.00", "stock": 0,
     "description": "Stores a closed laptop upright next to your monitor. Soft TPU grip inserts included."},
    {"sku": "PN-LS-003", "category": "laptop-stands", "name": "Ventilated cooling riser", "material": "PETG",
     "price": "999.00", "stock": 7,
     "description": "Honeycomb riser that lets air flow under your laptop. 4 cm lift."},
    # Phone & tablet stands
    {"sku": "PN-PS-001", "category": "phone-stands", "name": "Adjustable phone stand", "material": "PLA",
     "price": "349.00", "stock": 30, "is_featured": True,
     "description": "Fits phones up to 9 mm thick, portrait or landscape, with a charging cable slot."},
    {"sku": "PN-PS-002", "category": "phone-stands", "name": "Tablet stand with pen holder", "material": "PETG",
     "price": "599.00", "stock": 9,
     "description": "Holds tablets up to 13 inch at three angles, with a slot for your stylus."},
    {"sku": "PN-PS-003", "category": "phone-stands", "name": "Charging dock stand", "material": "PLA",
     "price": "449.00", "stock": 0,
     "description": "Phone stand with a hidden path for the cable of a wireless charging pad."},
    {"sku": "PN-PS-004", "category": "phone-stands", "name": "Car vent phone mount", "material": "PETG",
     "price": "399.00", "stock": 14,
     "description": "Clips onto most round and flat air vents. Heat-safe PETG."},
    # Desk organisers
    {"sku": "PN-DO-001", "category": "desk-organisers", "name": "Honeycomb pen holder", "material": "PLA",
     "price": "299.00", "stock": 25,
     "description": "Seven hexagon cells for pens, brushes and scissors."},
    {"sku": "PN-DO-002", "category": "desk-organisers", "name": "Cable clip set (6 pcs)", "material": "TPU",
     "price": "149.00", "stock": 0,
     "description": "Flexible clips that stick under the desk and keep cables tidy."},
    {"sku": "PN-DO-003", "category": "desk-organisers", "name": "Headphone hook", "material": "PETG",
     "price": "249.00", "stock": 18,
     "description": "Screws or clamps under your desk edge. Holds over-ear headphones."},
    {"sku": "PN-DO-004", "category": "desk-organisers", "name": "Modular desk tray", "material": "PLA",
     "price": "549.00", "stock": 6,
     "description": "Three trays that click together for keys, coins and sticky notes."},
    # Toys & fidgets
    {"sku": "PN-TY-001", "category": "toys", "name": "Flexi dragon", "material": "PLA",
     "price": "499.00", "stock": 20, "is_featured": True,
     "description": "Printed in one piece with moving joints. 25 cm long, silk rainbow colours."},
    {"sku": "PN-TY-002", "category": "toys", "name": "Articulated octopus", "material": "PLA",
     "price": "249.00", "stock": 0,
     "description": "Eight wiggly arms, printed fully assembled. A favourite with kids."},
    {"sku": "PN-TY-003", "category": "toys", "name": "Fidget gear cube", "material": "PLA",
     "price": "399.00", "stock": 11,
     "description": "Turn one face and all the gears move. Very satisfying."},
    {"sku": "PN-TY-004", "category": "toys", "name": "Classic tug boat", "material": "PLA",
     "price": "199.00", "stock": 40,
     "description": "The well-known 3D printing test boat, 6 cm long. A fun desk toy."},
    {"sku": "PN-TY-005", "category": "toys", "name": "Infinity fidget cube", "material": "TPU",
     "price": "349.00", "stock": 0,
     "description": "Folds over and over in your hand. Soft and quiet."},
    # Home decor
    {"sku": "PN-HD-001", "category": "home-decor", "name": "Spiral vase", "material": "PETG",
     "price": "899.00", "stock": 8, "is_featured": True,
     "description": "Watertight twisted vase, 20 cm tall. Use it for real or dried flowers."},
    {"sku": "PN-HD-002", "category": "home-decor", "name": "Moon lamp shade", "material": "PLA",
     "price": "1499.00", "stock": 3,
     "description": "Lithophane moon, 12 cm. Fits a standard LED tea light (included)."},
    {"sku": "PN-HD-003", "category": "home-decor", "name": "Geometric wall shelf", "material": "PLA",
     "price": "699.00", "stock": 0,
     "description": "Hexagon shelf for small plants and figures. Screws included."},
    # Planters
    {"sku": "PN-PL-001", "category": "planters", "name": "Self-watering planter", "material": "PETG",
     "price": "649.00", "stock": 10, "is_featured": True,
     "description": "A water tank in the base keeps herbs happy for a week."},
    {"sku": "PN-PL-002", "category": "planters", "name": "Low-poly succulent pot", "material": "PLA",
     "price": "299.00", "stock": 22,
     "description": "Faceted 8 cm pot with a drainage hole and saucer."},
    {"sku": "PN-PL-003", "category": "planters", "name": "Hanging air-plant holder", "material": "PLA",
     "price": "249.00", "stock": 0,
     "description": "Geometric holder with a cord for hanging in a window."},
    # Gaming accessories
    {"sku": "PN-GM-001", "category": "gaming", "name": "Controller wall mount (pair)", "material": "PETG",
     "price": "449.00", "stock": 15,
     "description": "Two universal mounts for most game controllers."},
    {"sku": "PN-GM-002", "category": "gaming", "name": "Headset stand", "material": "PLA",
     "price": "699.00", "stock": 5, "is_featured": True,
     "description": "Weighted base and a rounded top that protects the headband."},
    {"sku": "PN-GM-003", "category": "gaming", "name": "Dice tower", "material": "PLA",
     "price": "799.00", "stock": 0,
     "description": "For board game nights: dice roll down inside and land in the tray."},
    # Keychains & gifts
    {"sku": "PN-GF-001", "category": "gifts", "name": "Name keychain", "material": "PLA",
     "price": "149.00", "stock": 50,
     "description": "Two-colour keychain. Tell us the name in the order note (max 10 letters)."},
    {"sku": "PN-GF-002", "category": "gifts", "name": "Bookmark set (3 pcs)", "material": "PLA",
     "price": "199.00", "stock": 16,
     "description": "Thin and strong bookmarks with cat, leaf and rocket shapes."},
    {"sku": "PN-GF-003", "category": "gifts", "name": "Mini planet set", "material": "RESIN",
     "price": "999.00", "stock": 0,
     "description": "Eight painted resin planets on a display stand. Fine detail."},
]

DEMO_FAQS = [
    ("How long does delivery take?", "Ready-made prints ship in 2-3 working days. Custom prints depend on the quote."),
    ("How do I pay?", "You pay when your order arrives, in cash or by UPI. Delivery is free."),
    ("Which materials do you print with?", "PLA, PETG, ABS, flexible TPU and resin."),
    ("A product is sold out. Can I still get it?",
     "Yes. Open the product and press Request this item. We tell you the price and when we can print it."),
    ("You don't sell what I need. What now?",
     "Send a request from the Request a product page with a description or a link to a 3D model, and we reply with a quote."),
    ("Can I print my own design?", "Yes. Send a custom print request with a link to your 3D model and we will reply with a price."),
    ("How do I track my order?", "Open Track order and enter your order number and the email you ordered with."),
]


class Command(BaseCommand):
    """Add demo categories, products, FAQ entries and the settings row if they are missing."""

    help = "Add demo categories, products, product photos and FAQ entries (only the missing ones)."

    def handle(self, *args, **options):
        """Create what is missing and say how many were added."""
        store = StoreSettings.load()
        if not store.support_email:
            # A demo address (.example is reserved, it never reaches anyone).
            store.support_email = "help@printnest.example"
            store.save()

        categories = {}
        new_categories = 0
        for position, (slug, name, icon, description) in enumerate(DEMO_CATEGORIES, start=1):
            category, created = Category.objects.get_or_create(
                slug=slug, defaults={"name": name, "icon": icon, "description": description, "position": position}
            )
            categories[slug] = category
            new_categories += created

        new_products = 0
        new_photos = 0
        for data in DEMO_PRODUCTS:
            fields = {**data, "category": categories[data["category"]]}
            product, created = Product.objects.get_or_create(sku=fields.pop("sku"), defaults=fields)
            new_products += created
            new_photos += self.add_photo(product)

        # A welcome coupon to try the discount box in the cart (staff can switch it off).
        Coupon.objects.get_or_create(
            code="WELCOME10",
            defaults={
                "description": "10% off your order (up to Rs. 200) from Rs. 499",
                "kind": CouponKind.PERCENT,
                "value": 10,
                "min_order": 499,
                "max_discount": 200,
            },
        )

        new_faqs = 0
        for position, (question, answer) in enumerate(DEMO_FAQS, start=1):
            _faq, created = Faq.objects.get_or_create(
                question=question, defaults={"answer": answer, "position": position}
            )
            new_faqs += created

        # Policy pages with starter text; a page staff already edited is kept.
        new_pages = 0
        for page in PAGES:
            _page, created = Page.objects.get_or_create(slug=page["slug"], defaults=page)
            new_pages += created

        self.stdout.write(
            self.style.SUCCESS(
                f"Added {new_categories} categories, {new_products} products, "
                f"{new_photos} photos, {new_faqs} FAQ entries and {new_pages} pages."
            )
        )

    @staticmethod
    def add_photo(product):
        """Give a product its demo photo if it has no photo yet.

        Returns:
            1 if a photo was added, else 0 (it already had one, or there is
            no demo photo for this SKU).
        """
        photo = DEMO_PHOTOS / f"{product.sku}.jpg"
        if product.image or not photo.exists():
            return 0
        with photo.open("rb") as file:
            # The model gives the stored file a random name (product_image_path).
            product.image.save(photo.name, File(file), save=True)
        return 1
