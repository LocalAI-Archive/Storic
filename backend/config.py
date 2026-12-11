"""Desktop settings. Environment variables take precedence over .env."""
from os import getenv
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")


def loopback_url(value: str) -> str:
    url = urlsplit(value)
    if (url.scheme not in ("http", "https")
            or url.hostname not in ("127.0.0.1", "localhost", "::1")
            or url.username is not None or url.port == 0
            or any(c in value for c in "?#\\")
            or any(c.isspace() for c in value)):
        raise ValueError("Expected a loopback HTTP URL without credentials, query or fragment.")
    return value.rstrip("/")


ARCHIVE_DIR = Path(getenv("ARCHIVE_DIR", "./archive")).expanduser()
BACKEND_HOST = getenv("BACKEND_HOST", "127.0.0.1")
if BACKEND_HOST not in ("127.0.0.1", "localhost"):
    raise ValueError("Storic requires a loopback host.")
BACKEND_PORT = int(getenv("BACKEND_PORT", "8000"))
FRONTEND_PORT = int(getenv("FRONTEND_PORT", "5173"))
CORS_ORIGINS = [
    loopback_url(origin.strip()) for origin in
    getenv("CORS_ORIGINS", f"http://127.0.0.1:{FRONTEND_PORT}").split(",")
]


def tailnet_host(value: str) -> str:
    """Only a Tailscale MagicDNS name of this machine, as served by `tailscale serve` (HTTPS 443)."""
    host = value.strip().lower().rstrip(".")
    labels = host.split(".")
    if (not host.endswith(".ts.net") or len(labels) != 4
            or not all(l and all(c.isalnum() or c == "-" for c in l) for l in labels)):
        raise ValueError("Expected a Tailscale MagicDNS host such as pc.tailnet-1234.ts.net.")
    return host


# Optional: the phone app reaches the loopback backend through `tailscale serve`, which keeps the
# tailnet name in the Host header. Empty by default, so the desktop boundary is unchanged.
TAILNET_HOSTS = [tailnet_host(h) for h in getenv("TAILNET_HOSTS", "").split(",") if h.strip()]
LEMONADE_BASE_URL = loopback_url(
    getenv("LEMONADE_BASE_URL") or getenv("LOCAL_AI_BASE_URL") or "http://127.0.0.1:13305/api/v1"
)
LEMONADE_API_KEY = getenv("LEMONADE_API_KEY") or "lemonade"
MODEL_CHAT = getenv("MODEL_CHAT") or getenv("LOCAL_AI_CHAT_MODEL") or "Qwen3-VL-4B-Instruct-GGUF"
LOCAL_AI_TIMEOUT = float(getenv("LOCAL_AI_TIMEOUT", "120"))
