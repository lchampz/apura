"""Testes do cliente LLM e cache de fixtures."""

import json
import os
from pathlib import Path

import pytest

from apura.llm import DEFAULT_FIXTURES_DIR, _cache_key, completar, fixtures_dir


def test_fixtures_dir_default():
    assert fixtures_dir() == DEFAULT_FIXTURES_DIR
    assert str(fixtures_dir()).endswith("data/fixtures/llm")


def test_fixtures_dir_override(monkeypatch):
    monkeypatch.setenv("APURA_FIXTURES_DIR", "data/fixtures/custom")
    assert fixtures_dir() == Path("data/fixtures/custom")


def test_completar_usa_fixture_teresina(monkeypatch):
    monkeypatch.setenv("APURA_USE_FIXTURES", "1")
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    fixture_path = fixtures_dir() / "0b03c5db6edb03a2.json"
    assert fixture_path.exists(), "fixture Teresina bloco 7 ausente"
    payload = json.loads(fixture_path.read_text(encoding="utf-8"))
    prompt = payload["prompt"]
    model = payload["model"]

    resposta = completar(prompt, model=model)
    assert resposta == payload["response"]
    assert "expediente" in resposta


def test_completar_stub_sem_fixture(monkeypatch):
    monkeypatch.setenv("APURA_USE_FIXTURES", "1")
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    resposta = completar("prompt inexistente para teste stub xyz")
    assert resposta.startswith("[stub]")


def test_cache_key_deterministic():
    assert _cache_key("abc", "gpt-4o-mini") == _cache_key("abc", "gpt-4o-mini")
    assert _cache_key("abc", "gpt-4o-mini") != _cache_key("abd", "gpt-4o-mini")
