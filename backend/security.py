import ipaddress
import re
import socket
import threading
import time
from collections import deque
from urllib.parse import urlparse


MAX_URL_LENGTH = 2048
BLOCKED_HOSTNAMES = {"localhost", "localhost.localdomain", "metadata.google.internal"}
BLOCKED_SUFFIXES = (".localhost", ".local", ".internal")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def sanitize_header_value(value: str) -> str:
    """Strip CR/LF characters to prevent email/HTTP header injection."""
    return re.sub(r"[\r\n]+", " ", str(value or "")).strip()


def is_valid_email(email: str) -> bool:
    if not email or len(email) > 254:
        return False
    if "\r" in email or "\n" in email:
        return False
    return bool(EMAIL_RE.match(email.strip()))


def is_safe_http_url(url: str) -> bool:
    """Syntactic check ensuring a URL uses http/https and has a hostname (no credentials)."""
    if not isinstance(url, str):
        return False
    url = url.strip()
    if not url or len(url) > MAX_URL_LENGTH or any(c in url for c in ("\r", "\n", "\x00")):
        return False
    try:
        parsed = urlparse(url)
    except Exception:
        return False
    if parsed.scheme.lower() not in ("http", "https"):
        return False
    if not parsed.hostname or parsed.username or parsed.password:
        return False
    return True


def _is_ip_blocked(ip_str: str) -> bool:
    """Return True if an IP address is non-global (private, loopback, link-local, etc.)."""
    try:
        ip = ipaddress.ip_address(ip_str)
    except ValueError:
        return True

    # Unwrap IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped is not None:
        ip = ip.ipv4_mapped

    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
        or not ip.is_global
    )


def validate_product_url(url: str, resolve_dns: bool = True) -> str:
    """Validate a user-supplied URL to prevent SSRF against internal/metadata hosts.

    Raises ValueError with a safe user-facing message if the URL is invalid or blocked.
    """
    if not isinstance(url, str):
        raise ValueError("Invalid URL.")
    cleaned = url.strip()
    if not is_safe_http_url(cleaned):
        raise ValueError("URL must be a valid http:// or https:// address.")

    parsed = urlparse(cleaned)
    hostname = (parsed.hostname or "").lower().rstrip(".")

    if hostname in BLOCKED_HOSTNAMES or any(hostname.endswith(s) for s in BLOCKED_SUFFIXES):
        raise ValueError("URL host is not allowed.")

    # Direct IP literal check (works even without DNS resolution)
    try:
        ipaddress.ip_address(hostname)
        if _is_ip_blocked(hostname):
            raise ValueError("URL pointing to a private or reserved IP address is not allowed.")
    except ValueError as exc:
        if "not allowed" in str(exc):
            raise

    if resolve_dns:
        port = parsed.port or (443 if parsed.scheme.lower() == "https" else 80)
        try:
            addr_info = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
        except socket.gaierror as exc:
            raise ValueError("Could not resolve URL hostname.") from exc

        if not addr_info:
            raise ValueError("Could not resolve URL hostname.")

        for entry in addr_info:
            resolved_ip = entry[4][0]
            if _is_ip_blocked(resolved_ip):
                raise ValueError("URL resolves to a private or reserved IP address.")

    return cleaned


class SimpleRateLimiter:
    """Thread-safe bounded sliding-window rate limiter keyed by client/action."""

    def __init__(self, max_requests: int, window_seconds: int, max_keys: int = 10_000):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.max_keys = max_keys
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            # Periodic pruning if map gets large
            if len(self._hits) >= self.max_keys and key not in self._hits:
                stale_keys = [k for k, q in self._hits.items() if not q or q[-1] < cutoff]
                for k in stale_keys:
                    del self._hits[k]
                if len(self._hits) >= self.max_keys:
                    oldest_key = next(iter(self._hits))
                    del self._hits[oldest_key]

            dq = self._hits.get(key)
            if dq is None:
                dq = deque()
                self._hits[key] = dq

            while dq and dq[0] < cutoff:
                dq.popleft()

            if len(dq) >= self.max_requests:
                return False

            dq.append(now)
            return True
