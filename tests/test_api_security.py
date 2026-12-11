"""Exercise browser, filesystem and local model trust boundaries offline."""

import json

import httpx
import pytest

from backend import config, local_ai, schemas

from .test_backend_acceptance import client, confirm, error, pdf, preview, result, upload


@pytest.mark.parametrize("method", ["POST", "PUT", "PATCH", "DELETE"])
@pytest.mark.parametrize("origin", [None, "https://attacker.invalid", "null"])
def test_writes_require_exact_origin(client, method, origin):
    del client.headers["origin"]
    headers = {"origin": origin} if origin else {}
    response = client.request(method, "/api/ask", headers=headers, json={"question": "test"})
    assert response.status_code == 403
    error(response, "invalid_input")
    assert "access-control-allow-origin" not in response.headers
    local_ai.chat_json.assert_not_called()


def test_loopback_and_cors(client):
    assert config.BACKEND_HOST in ("localhost", "127.0.0.1")
    for host in ("attacker.invalid", "127.0.0.1:65534", "localhost.attacker.invalid:8000"):
        response = client.get("/api/folders", headers={"Host": host})
        error(response, "invalid_input")
    response = client.options("/api/ask", headers={"Access-Control-Request-Method": "POST"})
    assert response.headers["access-control-allow-origin"] == config.CORS_ORIGINS[0]
    foreign = client.get("/api/folders", headers={"Origin": "https://attacker.invalid"})
    assert "access-control-allow-origin" not in foreign.headers


def test_bad_requests_use_json_envelope(client):
    error(client.post("/api/ask", json={"question": "   "}), "invalid_input")
    error(client.post("/api/documents/file", json={}), "invalid_input")
    error(client.post("/api/documents/analyze"), "invalid_input")
    error(client.get("/api/documents?folder=../"), "invalid_input")
    for name, data in [("bad.pdf", b""), ("bad.pdf", b"plain text"), ("bad.jpg", pdf("Text"))]:
        error(upload(client, data, name), "invalid_input")
    local_ai.chat_json.assert_not_called()


@pytest.mark.parametrize("folder", ["Invoices/Shop", r"Invoices\Shop", "_inbox", ".attic", ".."])
def test_only_flat_folders(client, folder):
    error(confirm(client, preview(client, "Text"), folder=folder), "invalid_input")
    assert not result(client.get("/api/documents"))["documents"]


@pytest.mark.parametrize("name", [
    "../escape.pdf", r"..\escape.pdf", "/absolute.pdf", r"C:\private.pdf",
    "folder/text.pdf", "con.pdf", "AUX.txt.pdf", "PRN.pdf", "NUL.pdf", "COM1.pdf",
    "LPT9.pdf", "bad:stream.pdf", "report.exe", ".pdf", "",
])
def test_windows_safe_basename(client, name):
    key = preview(client, "Text")
    error(confirm(client, key, name), "invalid_input")
    assert (config.ARCHIVE_DIR / "_inbox" / f"{key}.pdf").exists()


def test_rejects_directory_escape(client, tmp_path):
    key = preview(client, "Text")
    outside = tmp_path / "outside"
    outside.mkdir()
    try:
        (config.ARCHIVE_DIR / "Invoices").symlink_to(outside, target_is_directory=True)
    except OSError as exc:
        pytest.skip(f"Cannot create directory symlink on this host: {exc}")
    error(confirm(client, key), "file_error")
    assert not list(outside.iterdir())
    assert not result(client.get("/api/documents"))["documents"]


@pytest.mark.parametrize("url", [
    "https://example.org", "http://127.0.0.1.example.org", "http://127.0.0.1@attacker.invalid",
    "http://user:pass@localhost", "http://localhost/?test", "http://localhost/#fragment",
    "file:///example", "http://0.0.0.0",
])
def test_model_url_requires_loopback(url):
    with pytest.raises(ValueError):
        config.loopback_url(url)


@pytest.mark.parametrize("success", [True, False])
def test_json_retry_and_disabled_thinking(monkeypatch, success):
    calls = []

    def respond(request):
        if request.url.path.endswith("/stats"):
            return httpx.Response(200, json={"device": "GPU", "tokens_per_second": 20})
        calls.append(json.loads(request.content))
        content = '```json\n{"ok": true}\n```' if success and len(calls) == 2 else "bad json"
        return httpx.Response(200, json={"choices": [{"message": {"content": content}}]})

    monkeypatch.setattr(local_ai, "_client", lambda: httpx.Client(transport=httpx.MockTransport(respond)))
    if success:
        body, meta = local_ai.chat_json("Test", "Question")
        assert body == {"ok": True} and meta.tokens_per_s == 20
    else:
        with pytest.raises(schemas.InvalidModelResponseError):
            local_ai.chat_json("Test", "Question")
    assert len(calls) == 2
    assert all(call["enable_thinking"] is False for call in calls)


@pytest.mark.parametrize(("failure", "expected"), [
    (httpx.ConnectError("offline"), schemas.ServerOfflineError),
    (httpx.ReadTimeout("slow"), schemas.ModelTimeoutError),
    (404, schemas.ModelNotFoundError),
])
def test_chat_errors(monkeypatch, failure, expected):
    def respond(request):
        if isinstance(failure, Exception):
            raise failure
        return httpx.Response(failure, json={"error": {"message": "missing model"}})

    monkeypatch.setattr(local_ai, "_client", lambda: httpx.Client(transport=httpx.MockTransport(respond)))
    with pytest.raises(expected):
        local_ai.chat_json("Test", "Question")


def test_live_metrics_shape_and_redirect_policy(monkeypatch):
    def respond(request):
        if request.url.path.endswith("/health"):
            return httpx.Response(200, json={
                "model_loaded": "test", "all_models_loaded": [{"type": "llm", "device": "cpu"}],
            })
        if request.url.path.endswith("/stats"):
            return httpx.Response(200, json={"tokens_per_second": 2.5})
        return httpx.Response(200, json={"choices": [{"message": {"content": "{}"}}]})

    with local_ai._client() as client:
        assert not client.follow_redirects and not client.trust_env
    monkeypatch.setattr(local_ai, "_client", lambda: httpx.Client(transport=httpx.MockTransport(respond)))
    health = local_ai.check_health()
    assert health.active_model == "test" and health.device == "cpu"
    _, meta = local_ai.chat_json("Test", "Question")
    assert meta.device == "cpu" and meta.tokens_per_s == 2.5


@pytest.mark.parametrize(("configured", "expected"), [(120, 5), (2, 2)])
def test_health_check_uses_short_timeout(monkeypatch, configured, expected):
    health_timeouts = []

    def respond(request):
        if request.url.path.endswith("/health"):
            health_timeouts.append(request.extensions["timeout"])
            return httpx.Response(200, json={"model_loaded": "test"})
        return httpx.Response(200, json={})

    monkeypatch.setattr(config, "LOCAL_AI_TIMEOUT", configured)
    monkeypatch.setattr(
        local_ai,
        "_client",
        lambda: httpx.Client(transport=httpx.MockTransport(respond), timeout=config.LOCAL_AI_TIMEOUT),
    )
    assert local_ai.check_health().active_model == "test"
    assert len(health_timeouts) == 1
    assert all(value == expected and value <= 5 for value in health_timeouts[0].values())


@pytest.mark.parametrize(("image_count", "expected_max_tokens"), [
    (None, 1024),
    (1, 2048),
    (2, 2048),
    (4, 4096),
    (8, 8192),
    (10, 8192),
])
def test_dynamic_max_tokens_for_text_and_vision(monkeypatch, image_count, expected_max_tokens):
    payloads = []

    def respond(request):
        if request.url.path.endswith(("/stats", "/health")):
            return httpx.Response(200, json={})
        payloads.append(json.loads(request.content))
        return httpx.Response(200, json={"choices": [{"message": {"content": '{"ok": true}'}}]})

    monkeypatch.setattr(local_ai, "_client", lambda: httpx.Client(transport=httpx.MockTransport(respond)))
    if image_count is None:
        body, _ = local_ai.chat_json("Test", "Question")
    else:
        body, _ = local_ai.vision_json("Test", [b"\x89PNG" for _ in range(image_count)])
    assert body == {"ok": True}
    assert len(payloads) == 1
    assert payloads[0]["max_tokens"] == expected_max_tokens


@pytest.mark.parametrize("content", [
    '```JSON\n{"ok": true}\n```',
    '```\n{"ok": true}\n```',
    'Here is the result:\n```json\n{"ok": true}\n```\nDone.',
])
def test_resilient_fenced_json_parses_without_retry(monkeypatch, content):
    calls = []

    def respond(request):
        if request.url.path.endswith(("/stats", "/health")):
            return httpx.Response(200, json={})
        calls.append(json.loads(request.content))
        return httpx.Response(200, json={"choices": [{"message": {"content": content}}]})

    monkeypatch.setattr(local_ai, "_client", lambda: httpx.Client(transport=httpx.MockTransport(respond)))
    body, _ = local_ai.chat_json("Test", "Question")
    assert body == {"ok": True}
    assert len(calls) == 1


@pytest.mark.parametrize("content", ["[1, 2, 3]", "bad json"])
def test_non_dict_or_invalid_json_retries_and_raises(monkeypatch, content):
    calls = []

    def respond(request):
        if request.url.path.endswith(("/stats", "/health")):
            return httpx.Response(200, json={})
        calls.append(json.loads(request.content))
        return httpx.Response(200, json={"choices": [{"message": {"content": content}}]})

    monkeypatch.setattr(local_ai, "_client", lambda: httpx.Client(transport=httpx.MockTransport(respond)))
    with pytest.raises(schemas.InvalidModelResponseError):
        local_ai.chat_json("Test", "Question")
    assert len(calls) == 2


def test_tailnet_host_is_opt_in(client, monkeypatch):
    tailnet = "pc.tailnet-1234.ts.net"
    error(client.get("/api/folders", headers={"Host": tailnet}), "invalid_input")
    monkeypatch.setattr(config, "TAILNET_HOSTS", [tailnet])
    assert client.get("/api/folders", headers={"Host": tailnet}).status_code == 200
    error(client.get("/api/folders", headers={"Host": "other.tailnet-1234.ts.net"}), "invalid_input")
    for bad in ("attacker.invalid", "pc.ts.net", "a.b.pc.tailnet.ts.net", "pc.tailnet.ts.net:8000"):
        with pytest.raises(ValueError):
            config.tailnet_host(bad)
