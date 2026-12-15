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
port that another program is already using.

In development, the login pages have **Dev login** buttons that create a
fake token (no login API yet).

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
