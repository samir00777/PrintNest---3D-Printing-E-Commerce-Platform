# PrintNest — 3D Printing E-Commerce Platform

PrintNest is an online store for 3D-printed products. Customers can buy
ready-made prints, send a custom print request and track their orders.
Staff manage everything from an admin panel.

## Project parts

The project runs as **two servers**: the Django API and one frontend app.

| Part | Folder | Dev port | URLs |
|---|---|---|---|
| Backend API (Django) | `backend` | 8000 | http://127.0.0.1:8000/api/health |
| Frontend (shop, customer account, staff admin) | `web/frontend` | 5173 | see below |
| Shared UI (components, styles, helpers) | `web/shared-ui` | — | imported by the frontend as `@shared` |

Frontend areas (one app, hash routes):

| Area | Code | Pages |
|---|---|---|
| Shop | `src/public-website/` | `#/`, `#/shop`, `#/custom-print`, `#/cart`, `#/track-order`, `#/faq` |
| Customer account | `src/user-panel/` | `#/login`, `#/register`, `#/orders`, `#/reviews`, `#/account` |
| Staff admin | `src/web-admin/` | `#/admin/login`, `#/admin/dashboard`, `#/admin/products`, `#/admin/orders`, `#/admin/custom-requests`, `#/admin/reviews`, `#/admin/content`, `#/admin/settings`, `#/admin/ai-assistant` |

## Tech stack

- Backend: Python 3.12+, Django 5.2 LTS, SQLite (local)
- Frontend: HTML, vanilla JavaScript (ES modules), Tailwind CSS v4, SCSS, Bootstrap Icons
- Build tools: Node.js + npm with Vite (no Node server)

## Getting started

<!-- TODO(week-1): full prerequisites and macOS/Linux steps (task W1-F1) -->

First-time setup on Windows (PowerShell), from the project folder:

```powershell
# Backend
cd backend
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env          # then set DJANGO_SECRET_KEY to a long random value
.venv\Scripts\python manage.py migrate
cd ..

# Frontend
cd web\frontend
npm install
copy .env.example .env
cd ..\..
```

Run (two terminals):

```powershell
# Terminal 1 — API on http://127.0.0.1:8000
cd backend
.venv\Scripts\python manage.py runserver

# Terminal 2 — website on http://localhost:5173
cd web\frontend
npm run dev
```

Then open http://localhost:5173. In development, the login pages have
**Dev login** buttons that create a fake token (no login API yet).
