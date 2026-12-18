"""Start both PrintNest dev servers with one command.

- Backend API (Django):  http://127.0.0.1:8000
- Frontend (Vite):       http://localhost:5173

Both run from the ONE project venv (.venv): Django with its Python, Vite
with the Node.js inside it (put there by setup_project.py). Run:
    .venv\\Scripts\\python run.py      (Windows)
    .venv/bin/python run.py          (macOS / Linux)
Started with another Python, it switches to the .venv Python by itself.
Press Ctrl+C once to stop both servers.
"""

import importlib.util
import os
import signal
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND_DIR = ROOT / "backend"
FRONTEND_DIR = ROOT / "web" / "frontend"
IS_WINDOWS = os.name == "nt"
VENV_DIR = ROOT / ".venv"
# Windows keeps venv programs in Scripts\, macOS/Linux in bin/.
VENV_BIN = VENV_DIR / ("Scripts" if IS_WINDOWS else "bin")
VENV_PYTHON = VENV_BIN / ("python.exe" if IS_WINDOWS else "python")
VENV_NODE = VENV_BIN / ("node.exe" if IS_WINDOWS else "node")
VENV_NPM = VENV_BIN / ("npm.cmd" if IS_WINDOWS else "npm")
SETUP_HINT = "Run the setup (safe to repeat):\n      py -3.12 setup_project.py   (or: python3.12 setup_project.py)"
BACKEND_PORT = 8000
FRONTEND_PORT = 5173
# Import names of the packages in requirements.txt that the backend needs.
PYTHON_PACKAGES = ("django", "corsheaders", "rest_framework", "rest_framework_simplejwt", "dotenv")


def port_in_use(port):
    """Return True if some program already answers on 127.0.0.1:<port>."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.5)
        return sock.connect_ex(("127.0.0.1", port)) == 0


def in_project_venv():
    """Return True if this Python is the one in the project's .venv."""
    return Path(sys.prefix).resolve() == VENV_DIR.resolve()


def read_env_file():
    """Return the settings in .env as a dict (the same file Django and Vite read)."""
    from dotenv import dotenv_values  # installed by requirements.txt

    return dotenv_values(ROOT / ".env")


def env_problems():
    """Check that the .env values fit together, so the two servers can talk."""
    settings = read_env_file()
    problems = []
    if settings.get("DJANGO_SECRET_KEY", "change-me") in ("", "change-me"):
        problems.append("DJANGO_SECRET_KEY in .env is not set. Delete .env and run the setup again, or set it by hand.")
    api_url = (settings.get("VITE_API_BASE_URL") or "").rstrip("/")
    if api_url not in (f"http://127.0.0.1:{BACKEND_PORT}/api", f"http://localhost:{BACKEND_PORT}/api"):
        problems.append(
            f"VITE_API_BASE_URL in .env is {api_url!r}; the backend runs on "
            f"http://127.0.0.1:{BACKEND_PORT}/api, so the shop could not reach it."
        )
    origins = [item.strip() for item in (settings.get("CORS_ALLOWED_ORIGINS") or "").split(",")]
    if f"http://localhost:{FRONTEND_PORT}" not in origins:
        problems.append(
            f"CORS_ALLOWED_ORIGINS in .env must include http://localhost:{FRONTEND_PORT} "
            "(the frontend), or Django blocks the shop's requests."
        )
    return problems


def find_problems():
    """Return a list of setup problems, each with the command that fixes it."""
    problems = []
    if sys.version_info < (3, 12):
        problems.append(f"Python 3.12+ is needed, this is {sys.version.split()[0]}. {SETUP_HINT}")
    missing = [name for name in PYTHON_PACKAGES if importlib.util.find_spec(name) is None]
    if missing:
        problems.append(f"Python packages are missing ({', '.join(missing)}). {SETUP_HINT}")
    if not (ROOT / ".env").is_file():
        problems.append(f"The .env file is missing. {SETUP_HINT}")
    elif not missing:
        problems.extend(env_problems())
    if not (VENV_NODE.is_file() and VENV_NPM.is_file()):
        problems.append(f"Node.js is not in .venv yet. {SETUP_HINT}")
    elif not (FRONTEND_DIR / "node_modules").is_dir():
        problems.append(f"Frontend packages are missing. {SETUP_HINT}")
    # On Windows a second Django server can start on a busy port WITHOUT an
    # error, and the old server keeps answering, so check before starting.
    for port, name in ((BACKEND_PORT, "backend"), (FRONTEND_PORT, "frontend")):
        if port_in_use(port):
            problems.append(
                f"Port {port} ({name}) is already used by another program, maybe an old "
                "server or another project. Stop it (Ctrl+C in its terminal) and try again."
            )
    return problems


def apply_migrations():
    """Bring the database up to date (e.g. new tables after a git pull).

    Returns True if it worked.
    """
    print("[run] updating the database: manage.py migrate")
    result = subprocess.run([sys.executable, "manage.py", "migrate", "--noinput"], cwd=BACKEND_DIR, env=venv_env(), check=False)
    return result.returncode == 0


def venv_env():
    """Environment for the servers: like an activated .venv (its Node.js first on PATH)."""
    env = dict(os.environ, VIRTUAL_ENV=str(VENV_DIR))
    env["PATH"] = str(VENV_BIN) + os.pathsep + env.get("PATH", "")
    return env


def start(name, command, cwd):
    """Start one server as a child process and return it."""
    print(f"[run] starting {name}: {' '.join(str(part) for part in command)}")
    return subprocess.Popen([str(part) for part in command], cwd=cwd, env=venv_env())


def stop(process):
    """Stop a server and every process it started (Django and Vite start helpers)."""
    if process.poll() is not None:
        return
    if IS_WINDOWS:
        # /T also stops child processes, /F forces it.
        subprocess.run(
            ["taskkill", "/PID", str(process.pid), "/T", "/F"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
    else:
        process.send_signal(signal.SIGINT)
    try:
        process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        process.kill()


def main():
    """Check the setup, start both servers and stop both when one ends or on Ctrl+C."""
    # Print each line at once, so messages appear in order with the servers' output.
    sys.stdout.reconfigure(line_buffering=True)
    if not in_project_venv():
        if not VENV_PYTHON.is_file():
            print(f"[run] The project venv (.venv) does not exist yet. {SETUP_HINT}")
            return 1
        # Started with another Python: run this file again with the .venv one.
        print("[run] switching to the project venv's Python (.venv)")
        try:
            return subprocess.run([str(VENV_PYTHON), __file__, *sys.argv[1:]], check=False).returncode
        except KeyboardInterrupt:
            return 0

    problems = find_problems()
    if problems:
        print("[run] Please fix this first:")
        for problem in problems:
            print(f"  - {problem}")
        return 1

    if not apply_migrations():
        print("[run] The database update failed; read the error above.")
        return 1

    servers = {
        "backend (Django)": start(
            "backend (Django)",
            [sys.executable, "manage.py", "runserver", f"127.0.0.1:{BACKEND_PORT}"],
            BACKEND_DIR,
        ),
        "frontend (Vite)": start(
            "frontend (Vite)",
            [VENV_NPM, "run", "dev"],
            FRONTEND_DIR,
        ),
    }
    print(f"[run] Open http://localhost:{FRONTEND_PORT}  -  press Ctrl+C to stop both servers.")

    exit_code = 0
    try:
        # Wait while both servers are running.
        while all(process.poll() is None for process in servers.values()):
            time.sleep(0.5)
        # One server stopped by itself (for example its port is busy):
        # say which one, then stop the other one too (in "finally").
        for name, process in servers.items():
            if process.poll() is not None:
                print(f"[run] {name} stopped (exit code {process.returncode}).")
        exit_code = 1
    except KeyboardInterrupt:
        pass  # Ctrl+C: normal way to stop
    finally:
        print("[run] stopping servers...")
        for process in servers.values():
            stop(process)
        print("[run] stopped.")
    return exit_code


if __name__ == "__main__":
    sys.exit(main())
