"""Set up PrintNest in ONE venv (.venv in this folder): Python packages AND Node.js.

Run it once from the project root, with any Python 3.12+:
    py -3.12 setup_project.py        (Windows; or: python3.12 setup_project.py)
    python3.12 setup_project.py      (macOS / Linux)
Safe to run again: every step skips what is already done. Then start both
servers with:  .venv\\Scripts\\python run.py
"""

import os
import secrets
import subprocess
import sys
import venv
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VENV_DIR = ROOT / ".venv"
FRONTEND_DIR = ROOT / "web" / "frontend"
BACKEND_DIR = ROOT / "backend"
IS_WINDOWS = os.name == "nt"
# Windows keeps venv programs in Scripts\, macOS/Linux in bin/.
VENV_BIN = VENV_DIR / ("Scripts" if IS_WINDOWS else "bin")
VENV_PYTHON = VENV_BIN / ("python.exe" if IS_WINDOWS else "python")
VENV_NODE = VENV_BIN / ("node.exe" if IS_WINDOWS else "node")
VENV_NPM = VENV_BIN / ("npm.cmd" if IS_WINDOWS else "npm")
# The Node.js version put into .venv (an LTS version that Vite 8 supports).
NODE_VERSION = "24.24.0"


def step(text):
    """Print the name of the next setup step."""
    print(f"\n[setup] {text}")


def run(command, cwd=ROOT, env=None):
    """Run a command, show its output, and stop the setup if it fails."""
    result = subprocess.run([str(part) for part in command], cwd=cwd, env=env, check=False)
    if result.returncode != 0:
        print(f"[setup] FAILED: {' '.join(str(part) for part in command)}")
        sys.exit(1)


def venv_env():
    """Environment for programs run inside the venv (like an activated venv)."""
    env = dict(os.environ, VIRTUAL_ENV=str(VENV_DIR))
    env["PATH"] = str(VENV_BIN) + os.pathsep + env.get("PATH", "")
    return env


def make_venv():
    """Create .venv with this Python, if it does not exist yet."""
    step("1/6 Python venv (.venv)")
    if VENV_PYTHON.is_file():
        print("  already there")
        return
    venv.EnvBuilder(with_pip=True).create(VENV_DIR)
    print(f"  created with Python {sys.version.split()[0]}")


def install_python_packages():
    """Install the exact packages from requirements.txt into .venv."""
    step("2/6 Python packages (requirements.txt)")
    run([VENV_PYTHON, "-m", "pip", "install", "--disable-pip-version-check", "-q", "-r", "requirements.txt"])
    print("  done")


def install_node():
    """Put Node.js + npm into .venv with nodeenv (downloads Node once)."""
    step(f"3/6 Node.js {NODE_VERSION} inside .venv")
    if VENV_NODE.is_file() and VENV_NPM.is_file():
        print("  already there")
        return
    # -p = add Node to the venv named by VIRTUAL_ENV (this project's .venv).
    run([VENV_PYTHON, "-m", "nodeenv", "-p", f"--node={NODE_VERSION}"], env=venv_env())
    print("  done")


def make_env_file():
    """Create .env from .env.example with a new random DJANGO_SECRET_KEY."""
    step("4/6 settings file (.env)")
    env_file = ROOT / ".env"
    if env_file.is_file():
        print("  already there (not changed)")
        return
    text = (ROOT / ".env.example").read_text(encoding="utf-8")
    text = text.replace("DJANGO_SECRET_KEY=change-me", f"DJANGO_SECRET_KEY={secrets.token_urlsafe(50)}")
    env_file.write_text(text, encoding="utf-8")
    print("  created from .env.example, with a new random secret key")


def install_frontend_packages():
    """Install the frontend packages with the npm inside .venv."""
    step("5/6 frontend packages (web/frontend, npm)")
    # npm ci installs exactly what package-lock.json lists.
    run([VENV_NPM, "ci", "--no-audit", "--no-fund"], cwd=FRONTEND_DIR, env=venv_env())
    print("  done")


def prepare_database():
    """Create the database tables and add the demo shop (both safe to repeat)."""
    step("6/6 database (migrate + demo products)")
    run([VENV_PYTHON, "manage.py", "migrate", "--noinput"], cwd=BACKEND_DIR, env=venv_env())
    run([VENV_PYTHON, "manage.py", "seed_demo"], cwd=BACKEND_DIR, env=venv_env())


def main():
    """Run every setup step in order."""
    # Print each line at once, so the step titles appear before each command's output.
    sys.stdout.reconfigure(line_buffering=True)
    if sys.version_info < (3, 12):
        print(f"[setup] Python 3.12+ is needed, this is {sys.version.split()[0]}.")
        print("  Try:  py -3.12 setup_project.py   (or: python3.12 setup_project.py)")
        return 1
    make_venv()
    install_python_packages()
    install_node()
    make_env_file()
    install_frontend_packages()
    prepare_database()
    print("\n[setup] All set. Next steps:")
    print("  - A staff login for the admin pages (once):")
    print(f"      {VENV_PYTHON.relative_to(ROOT)} backend{os.sep}manage.py createsuperuser")
    print("  - Start both servers:")
    print(f"      {VENV_PYTHON.relative_to(ROOT)} run.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
