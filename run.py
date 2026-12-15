"""Start both PrintNest dev servers with one command.

- Backend API (Django):  http://127.0.0.1:8000
- Frontend (Vite):       http://localhost:5173

Run from the project root with the root .venv's Python:
    .venv\\Scripts\\python run.py      (Windows)
    .venv/bin/python run.py          (macOS / Linux)
Press Ctrl+C once to stop both servers.
"""

import importlib.util
import os
import shutil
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
BACKEND_PORT = 8000
FRONTEND_PORT = 5173
# Import names of the packages in requirements.txt that the backend needs.
PYTHON_PACKAGES = ("django", "corsheaders", "rest_framework", "rest_framework_simplejwt", "dotenv")


def port_in_use(port):
    """Return True if some program already answers on 127.0.0.1:<port>."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.5)
        return sock.connect_ex(("127.0.0.1", port)) == 0


def find_problems():
    """Return a list of setup problems, each with the command that fixes it."""
    problems = []
    if sys.version_info < (3, 12):
        problems.append(
            f"Python 3.12+ is needed, this is {sys.version.split()[0]}. "
            "Run this file with the project's .venv Python (see the README)."
        )
    missing = [name for name in PYTHON_PACKAGES if importlib.util.find_spec(name) is None]
    if missing:
        problems.append(
            f"Python packages are missing ({', '.join(missing)}). Run:\n"
            "      .venv\\Scripts\\python -m pip install -r requirements.txt"
        )
    if not (ROOT / ".env").is_file():
        problems.append("The .env file is missing. Run:\n      copy .env.example .env")
    if shutil.which("npm") is None:
        problems.append("npm was not found. Install Node.js (LTS) and open a new terminal.")
    elif not (FRONTEND_DIR / "node_modules").is_dir():
        problems.append("Frontend packages are missing. Run:\n      cd web\\frontend && npm install")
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
    result = subprocess.run([sys.executable, "manage.py", "migrate", "--noinput"], cwd=BACKEND_DIR, check=False)
    return result.returncode == 0


def start(name, command, cwd):
    """Start one server as a child process and return it."""
    print(f"[run] starting {name}: {' '.join(command)}")
    return subprocess.Popen(command, cwd=cwd)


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
            [shutil.which("npm"), "run", "dev"],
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
