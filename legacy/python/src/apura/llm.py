"""Cliente LLM provider-agnostic com cache de fixtures."""

from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_FIXTURES_DIR = REPO_ROOT / "data" / "fixtures" / "llm"


def fixtures_dir() -> Path:
    """Diretório de fixtures LLM (override via APURA_FIXTURES_DIR)."""
    custom = os.getenv("APURA_FIXTURES_DIR")
    if custom:
        return Path(custom)
    return DEFAULT_FIXTURES_DIR


def _cache_key(prompt: str, model: str) -> str:
    raw = f"{model}:{prompt}"
    return hashlib.sha256(raw.encode()).hexdigest()[:16]


def _fixture_path(key: str) -> Path:
    base = fixtures_dir()
    base.mkdir(parents=True, exist_ok=True)
    return base / f"{key}.json"


def completar(prompt: str, *, model: str | None = None) -> str:
    """Completa prompt via LLM ou fixture cacheada."""
    model = model or os.getenv("LLM_MODEL", "gpt-4o-mini")
    use_fixtures = os.getenv("APURA_USE_FIXTURES", "0") == "1"
    key = _cache_key(prompt, model)
    path = _fixture_path(key)

    if use_fixtures and path.exists():
        return json.loads(path.read_text(encoding="utf-8"))["response"]

    api_key = os.getenv("LLM_API_KEY")
    if not api_key:
        return "[stub] configure LLM_API_KEY ou APURA_USE_FIXTURES=1"

    # Provider-agnostic: OpenAI-compatible por default
    import requests

    base = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1")
    response = requests.post(
        f"{base}/chat/completions",
        headers={"Authorization": f"Bearer {api_key}"},
        json={
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0,
        },
        timeout=60,
    )
    response.raise_for_status()
    content = response.json()["choices"][0]["message"]["content"]

    path.write_text(
        json.dumps({"prompt": prompt, "model": model, "response": content}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return content


if __name__ == "__main__":
    import sys

    mode = sys.argv[1] if len(sys.argv) > 1 else "help"
    if mode == "baseline":
        prompt_path = REPO_ROOT / "baseline" / "prompt.md"
        prompt = prompt_path.read_text(encoding="utf-8")
        print(completar(prompt))
    else:
        print("Uso: python -m apura.llm --mode baseline")
