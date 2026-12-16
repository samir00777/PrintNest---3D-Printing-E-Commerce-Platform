# PrintNest — 3D Printing E-Commerce Platform

PrintNest is an online store for 3D-printed products. Customers can buy
ready-made prints, send a custom print request and track their orders.
Staff manage everything from an admin panel.

## Project parts

The project runs as **two servers**: the Django API and one frontend app.
**Django does the work**: it stores the data and checks every rule (logins,
staff rights, prices, totals, stock, order and quote steps). The frontend only
shows what the API sends and sends back what the user typed.

| Part | Folder | Dev port | URLs |
|---|---|---|---|
| Backend API (Django) | `backend` | 8000 | http://127.0.0.1:8000/api/health |
| Frontend (shop, customer account, staff admin) | `web/frontend` | 5173 | see below |
| Shared UI (components, styles, helpers) | `web/shared-ui` | — | imported by the frontend as `@shared` |

Frontend areas (one app, hash routes):

| Area | Code | Pages |
|---|---|---|
| Shop | `src/public-website/` | `#/`, `#/shop`, `#/product?id=1`, `#/request`, `#/cart`, `#/track-order`, `#/faq` |
| Customer account | `src/user-panel/` | `#/login`, `#/register`, `#/orders`, `#/wishlist`, `#/reviews`, `#/account` |
| Staff admin | `src/web-admin/` | `#/admin/login`, `#/admin/dashboard`, `#/admin/products`, `#/admin/categories`, `#/admin/orders`, `#/admin/custom-requests`, `#/admin/reviews`, `#/admin/content`, `#/admin/settings`, `#/admin/ai-assistant` |

## Tech stack

- Backend: Python 3.12+, Django 5.2 LTS, Django REST framework, Simple JWT (login tokens), SQLite (local)
- Frontend: HTML, vanilla JavaScript (ES modules), Tailwind CSS v4, SCSS, Bootstrap Icons
- Build tools: Node.js + npm with Vite (no Node server)

## Project root files

| File | What it is |
|---|---|
| `.venv/` | The one Python environment (Python 3.12) for the backend. Not in git. |
| `requirements.txt` | Python packages for the backend. |
| `.env.example` | Settings for BOTH servers. Copy it to `.env` (not in git). |
| `run.py` | Starts both servers with one command. |

## Getting started

<!-- TODO(week-1): full prerequisites and macOS/Linux steps (task W1-F1) -->

You need Python 3.12+ and Node.js (LTS). First-time setup on Windows
(PowerShell), from the project root folder:

```powershell
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env
# Open .env and set DJANGO_SECRET_KEY to a long random value. Make one with:
.venv\Scripts\python -c "import secrets; print(secrets.token_urlsafe(50))"

.venv\Scripts\python backend\manage.py migrate
# A staff account for the admin pages (asks for email, username, password):
.venv\Scripts\python backend\manage.py createsuperuser
# Fill the shop: 8 categories, 28 products (some sold out) with photos, and FAQ. Without it the shop is empty (safe to run again):
.venv\Scripts\python backend\manage.py seed_demo

cd web\frontend
npm install
cd ..\..
```

Run both servers (one terminal, from the project root):

```powershell
.venv\Scripts\python run.py
```

Then open http://localhost:5173 (the API is on http://127.0.0.1:8000).
Press **Ctrl+C** once to stop both. `run.py` first checks the setup and
tells you the exact command to fix anything that is missing, including a
port that another program is already using. It also runs `migrate`, so new
database tables from a `git pull` are added by themselves.

- Customers: **Create an account** on the site (`#/register`).
- Staff: log in at `#/admin/login` with the `createsuperuser` account. The
  Django admin at http://127.0.0.1:8000/admin/ uses the same account.

You can still start the servers one by one if you prefer (two terminals):
`cd backend; ..\.venv\Scripts\python manage.py runserver` and
`cd web\frontend; npm run dev`.

## Is the frontend connected to the backend?

The home page and the admin dashboard show an **API status** badge. It checks
`GET /api/health` again every few seconds, so starting or stopping the backend
shows up by itself (no page reload). During development it also says how to
fix the problem:

| Badge | Meaning | Fix |
|---|---|---|
| API online | The PrintNest API works from this page. | — |
| API offline | Nothing answers at `VITE_API_BASE_URL`. | Start the backend: `.venv\Scripts\python run.py`. |
| Wrong server on the API port | Another program (often another project's `runserver`) uses port 8000. On Windows a second `runserver` starts on a busy port **without an error**, but the old one keeps answering. | Stop the other program (Ctrl+C in its terminal), then start PrintNest. |
| API blocked for this address | PrintNest runs, but this page's address is not in `CORS_ALLOWED_ORIGINS`. | Add the address shown to `CORS_ALLOWED_ORIGINS` in `.env` and restart the backend. |
| API error | The backend crashed while answering (5xx). | Read the error in the backend terminal. |
| API not answering | The backend took over 5 seconds. | Restart the backend. |

You can also open http://127.0.0.1:8000/api/health in the browser: PrintNest
answers `{"status": "ok", "service": "printnest-api", ...}`.

## API (Django REST framework)

All paths start with http://127.0.0.1:8000/api. In debug mode you can open
them in the browser to read the data. "Staff" means a user with `is_staff`.

| Path | Who | What |
|---|---|---|
| `POST auth/register/`, `auth/login/` | anyone | Create an account / log in with email + password. Answer: `access` + `refresh` tokens and the user. |
| `POST auth/refresh/`, `auth/logout/` | anyone with a token | New access token (the old refresh token is blocked) / log out. |
| `GET, PATCH auth/me/` | logged in | Your profile (only the name can change). |
| `GET catalog/categories/` | anyone | Shop categories with how many products each has and a cover photo (staff can add, edit, delete). |
| `GET catalog/products/` | anyone | Products in the shop; `?search=`, `?category=<slug>`, `?material=`, `?in_stock=1` (or `0` = sold out), `?featured=1`, `?sort=name\|price\|-price\|newest`. Staff also see hidden ones. |
| `POST, PATCH, DELETE catalog/products/<id>/` | staff | Add, edit, delete products. |
| `POST, DELETE catalog/products/<id>/image/` | staff | Upload (JPG/PNG/WebP, max 2 MB, checked by Django) or remove the product photo. |
| `GET, POST catalog/wishlist/`, `DELETE catalog/wishlist/<product id>/` | logged in | Your saved products. Product lists also say `in_wishlist` for you. |
| `POST orders/preview/` | anyone | Prices a cart (`items: [{product, quantity}]`): lines, subtotal, delivery fee (free for now), total, how to pay (on delivery) and stock problems. |
| `GET, POST orders/` | logged in | Your orders / place an order. Django works out the total and takes the stock. Staff see all (`?status=`). |
| `PATCH orders/<id>/` | staff | Next status; only allowed steps (e.g. pending → confirmed). |
| `POST orders/<id>/cancel/` | owner (while pending) or staff | Cancel; items go back into stock. |
| `POST orders/track/` | anyone | Order number + email → status. |
| `GET, POST requests/` | send: anyone, list: logged in | Requests: `kind` = `product` (not in the shop), `restock` (a sold-out product, with `product` id) or `custom` (own design). Yours; staff see all (`?status=`, `?kind=`). |
| `PATCH requests/<id>/` | staff | Quote (needs a price), reject, complete, reply. |
| `POST requests/<id>/accept/`, `decline/` | the customer who asked | Answer a quote. |
| `GET content/faqs/`, `GET content/settings/` | anyone | FAQ entries and store settings (staff can change them). |
| `GET dashboard/` | staff | Numbers for the admin dashboard and the most-wished products. |
| `GET choices/` | anyone | Drop-down lists (materials, statuses, request types, shop sort orders) from Django. |

Product photos are saved in `backend/media/` (not in git). In development
Django serves them at http://127.0.0.1:8000/media/. Products without a photo
show their category icon.

`seed_demo` gives 26 demo products a real photo from
`backend/content/demo_photos/` (free stock photos, credits in `CREDITS.md`
there). It only adds a photo to a product that has none, so photos staff
upload are never replaced.

Login tokens: the access token lasts 30 minutes and the frontend renews it
with the refresh token (7 days) by itself. Logging out blocks the refresh
token in Django.
