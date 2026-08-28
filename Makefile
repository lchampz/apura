.PHONY: setup baseline eval boletim site trajetorias test pipeline

PYTHON := $(shell if [ -x .venv/bin/python ]; then echo .venv/bin/python; else echo python3; fi)
UV ?= uv

setup:
	$(UV) sync --all-extras
	@echo "Ambiente pronto. Copie .env.example para .env se for usar LLM."

baseline: pipeline

pipeline:
	$(PYTHON) -m apura.baseline_runner --offline

eval:
	$(PYTHON) eval/run.py

boletim:
	$(PYTHON) -c "from apura.editor import gerar_edicao; from pathlib import Path; gerar_edicao(Path('site/edicao.json'))"

site:
	@echo "Abrindo site estático em http://localhost:8080"
	cd site && $(PYTHON) -m http.server 8080

trajetorias:
	@echo "Exportando trajetorias de data/trajetorias/ ..."
	@ls -la data/trajetorias/ 2>/dev/null || echo "(vazio — preencher no D2/D3)"

test:
	$(PYTHON) -m pytest tests/ -q

download-cases:
	$(PYTHON) -c "from apura.coletor import baixar_diarios_teste; baixar_diarios_teste()"

municipios:
	$(PYTHON) scripts/selecionar_municipios.py
