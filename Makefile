.PHONY: setup baseline eval boletim distribute site landing trajetorias test pipeline

PYTHON := $(shell if [ -x .venv/bin/python ]; then echo .venv/bin/python; else echo python3; fi)
UV ?= uv

setup:
	$(UV) sync --all-extras
	@echo "Ambiente pronto. Copie .env.example para .env se for usar LLM."

baseline: pipeline

pipeline:
	$(PYTHON) -m apura.baseline_runner --offline

eval:
	$(PYTHON) eval/run.py $(if $(HOLDOUT),--holdout,)

boletim:
	$(PYTHON) -c "from apura.editor import gerar_edicao; from pathlib import Path; gerar_edicao(Path('site/edicao.json'))"

distribute:
	$(PYTHON) -c "from apura.distribuicao import distribuir; from pathlib import Path; distribuir(Path('site/edicao.json'))"

landing:
	cd landing && npm ci && npm run build

site:
	@echo "Abrindo site estático em http://localhost:8080"
	@echo "Landing React: http://localhost:8080/landing/ (run make landing first)"
	cd site && $(PYTHON) -m http.server 8080

trajetorias:
	$(PYTHON) -m apura.trajetoria

test:
	$(PYTHON) -m pytest tests/ -q

download-cases:
	$(PYTHON) -c "from apura.coletor import baixar_diarios_teste; baixar_diarios_teste()"

municipios:
	$(PYTHON) scripts/selecionar_municipios.py
