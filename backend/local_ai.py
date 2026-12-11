"""The only network client in the desktop backend."""
import base64
import json
import math
import re
import socket
from time import perf_counter

import httpx
import openai

from . import config
from .schemas import (
    HealthStatus, InvalidModelResponseError, ModelNotFoundError,
    ModelTimeoutError, ResponseMeta, ServerOfflineError,
)


def _client() -> httpx.Client:
    return httpx.Client(
        trust_env=False, follow_redirects=False, timeout=config.LOCAL_AI_TIMEOUT,
        headers={"Authorization": f"Bearer {config.LEMONADE_API_KEY}"},
    )


def _optional(client: httpx.Client, endpoint: str) -> dict:
    try:
        response = client.get(f"{config.LEMONADE_BASE_URL}/{endpoint}",
                              timeout=min(config.LOCAL_AI_TIMEOUT, 2))
        data = response.raise_for_status().json()
        return data if isinstance(data, dict) else {}
    except (httpx.HTTPError, ValueError):
        return {}  # Optional metrics must not invalidate a successful request.


def _metrics(data: dict) -> dict:
    device = data.get("device")
    rate = data.get("tokens_per_s", data.get("tokens_per_second"))
    return {
        "device": device if isinstance(device, str) else None,
        "tokens_per_s": rate if isinstance(rate, (int, float)) and math.isfinite(rate) else None,
    }


def _loaded(health: dict) -> dict:
    models = health.get("all_models_loaded") or health.get("loaded_models") or []
    if not isinstance(models, list):
        return {}
    for entry in models:
        if isinstance(entry, str):
            entry = {"model_name": entry}
        if isinstance(entry, dict) and entry.get("type", "llm") == "llm":
            return entry
    return {}


def check_health() -> HealthStatus:
    with _client() as client:
        try:
            response = client.get(f"{config.LEMONADE_BASE_URL}/health",
                                  timeout=min(config.LOCAL_AI_TIMEOUT, 5))
            health = response.raise_for_status().json()
        except httpx.TimeoutException:
            raise ModelTimeoutError() from None
        except httpx.HTTPError:
            raise ServerOfflineError() from None
        except ValueError:
            raise InvalidModelResponseError() from None
        if not isinstance(health, dict):
            raise InvalidModelResponseError()
        data = {**_loaded(health), **health, **_optional(client, "stats")}
        model = data.get("active_model") or data.get("model_loaded") or data.get("model_name")
        return HealthStatus(
            host_label=f"{socket.gethostname()} · local",
            active_model=model if isinstance(model, str) else None,
            **_metrics(data),
        )


def vision_json(system_prompt: str, images: list[bytes]) -> tuple[dict, ResponseMeta]:
    content = [{"type": "text", "text": "Read these pages in order as one document."}]
    for image in images:
        mime = "image/png" if image.startswith(b"\x89PNG") else "image/jpeg"
        url = f"data:{mime};base64,{base64.b64encode(image).decode('ascii')}"
        content.append({"type": "image_url", "image_url": {"url": url}})
    return chat_json(system_prompt, content)


def _parse_json_object(content: str) -> dict:
    text = content.strip()
    candidate = text
    if candidate.startswith("```") and candidate.endswith("```"):
        candidate = re.sub(r"^[ \t]*[a-zA-Z0-9_-]+\s+", "", candidate[3:-3]).strip()
    try:
        result = json.loads(candidate)
    except ValueError:
        match = re.search(r"```(?:[a-zA-Z0-9_-]+)?\s*(\{.*?\})\s*```", text, re.S)
        if not match:
            raise ValueError("Invalid JSON object") from None
        result = json.loads(match.group(1))
    if not isinstance(result, dict):
        raise ValueError("Expected JSON object")
    return result


def chat_json(system_prompt: str, user_prompt: str | list[dict]) -> tuple[dict, ResponseMeta]:
    started = perf_counter()
    if isinstance(user_prompt, list):
        images = sum(1 for part in user_prompt if isinstance(part, dict) and part.get("type") == "image_url")
        max_tokens = min(8192, max(2048, images * 1024))
    else:
        max_tokens = 1024
    with _client() as client:
        ai = openai.OpenAI(
            base_url=config.LEMONADE_BASE_URL, api_key=config.LEMONADE_API_KEY,
            http_client=client, max_retries=0, timeout=config.LOCAL_AI_TIMEOUT,
        )
        for attempt in range(2):
            try:
                reply = ai.chat.completions.create(
                    model=config.MODEL_CHAT,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    temperature=0, max_tokens=max_tokens,
                    extra_body={"enable_thinking": False},
                )
                result = _parse_json_object(reply.choices[0].message.content)
                stats = _optional(client, "stats")
                if not stats.get("device"):
                    stats["device"] = _loaded(_optional(client, "health")).get("device")
                return result, ResponseMeta(
                    model=config.MODEL_CHAT, duration_s=round(perf_counter() - started, 3),
                    **_metrics(stats),
                )
            except openai.APITimeoutError:
                raise ModelTimeoutError() from None
            except openai.APIConnectionError:
                raise ServerOfflineError() from None
            except openai.APIStatusError as exc:
                if exc.status_code == 404 or exc.code == "model_not_found":
                    raise ModelNotFoundError() from None
                raise InvalidModelResponseError() from None
            except (ValueError, AttributeError, IndexError, TypeError, openai.APIResponseValidationError):
                pass
            if attempt == 0:
                system_prompt += "\nReturn only a valid JSON object, without Markdown."
    raise InvalidModelResponseError()
