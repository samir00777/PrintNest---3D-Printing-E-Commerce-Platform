"""Starter text for the shop's policy pages (seed_demo adds them once).

It describes how this shop works today: pay on delivery, free delivery,
cancel while the order is pending. Staff should check and change it on
the admin Pages screen before the shop takes real orders.
"""

PAGES = [
    {
        "slug": "shipping",
        "title": "Shipping",
        "position": 1,
        "body": """We print most items to order, so please allow a few days before your parcel leaves our workshop.

## How it works
- After you order, we confirm it and start printing.
- When it is packed and sent, your order moves to "Shipped" and we email you.
- You can follow every step on the Track order page with your order number and email.

## Cost
Delivery is free on every order.

## Where we deliver
We deliver to addresses in India with a 6-digit PIN code.

## Questions
Write to us at the email shown at the bottom of every page. Please add your order number.""",
    },
    {
        "slug": "returns",
        "title": "Returns and cancellations",
        "position": 2,
        "body": """## Cancel an order
You can cancel an order yourself on the My orders page while it is still "Pending". Once we have confirmed it and started printing, write to us and we will see what we can do.

## Damaged or wrong item
If your item arrives broken or is not what you ordered, email us as soon as you can with your order number and a photo. We will reprint it or refund you.

## Custom prints
Items printed to your own design or size are made just for you, so we can only take them back if they are damaged or not what we agreed.

## Refunds
You pay when your order arrives, so for an order you cancel before delivery there is nothing to refund. For a refund after delivery we agree the payment method with you by email.""",
    },
    {
        "slug": "privacy",
        "title": "Privacy",
        "position": 3,
        "body": """This page explains what we keep about you and why.

## What we keep
- Your account: name, email and a scrambled form of your password (we can never see the password itself).
- Your orders: the delivery name, email, phone, address and what you bought.
- Your requests and reviews, if you send any.
- Your cart and wishlist choices are kept in your own browser.

## Why
We use this only to make and deliver your orders, to email you about them, and to answer your requests. We do not sell your details or send you adverts.

## Who else sees it
Only our staff, and the delivery company gets the address it needs for your parcel.

## Your choices
You can change your name on the My account page. To see, correct or delete everything we keep about you, email us from the address on your account.""",
    },
    {
        "slug": "terms",
        "title": "Terms of sale",
        "position": 4,
        "body": """These terms apply when you order from this shop.

## Prices
Prices are in Indian rupees. The price you pay is the one shown in your cart when you place the order. A coupon only works if it is valid when you order.

## Payment
You pay on delivery, in cash or by UPI.

## Products
Our items are 3D printed. Small lines from the printing and small colour differences from the photos are normal and are not a fault.

## Your account
Keep your password to yourself. You can reset it any time from the login page.

## Contact
Questions about an order? Email us at the address at the bottom of every page.""",
    },
]
