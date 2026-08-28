.PHONY: setup baseline eval boletim distribute site landing trajetorias test pipeline

PYTHON := $(shell if [ -x legacy/python/.venv/bin/python ]; then echo legacy/python/.venv/bin/python; elif [ -x .venv/bin/python ]; then echo .venv/bin/python; else echo python3; fi)
UV ?= uv

setup:
	$(UV) sync --directory legacy/python --all-extras
	@echo "Legacy Python env ready. For Node: npm install"

baseline: pipeline

pipeline:
	npm run baseline

eval:
	npm run eval -- $(if $(HOLDOUT),--holdout,)

boletim:
	$(PYTHON) -c "import sys; sys.path.insert(0,'legacy/python/src'); from apura.editor import gerar_edicao; from pathlib import Path; gerar_edicao(Path('site/edicao.json'))"

distribute:
	$(PYTHON) -c "import sys; sys.path.insert(0,'legacy/python/src'); from apura.distribuicao import distribuir; from pathlib import Path; distribuir(Path('site/edicao.json'))"

landing:
	cd landing && npm ci && npm run build

site:
	@echo "Abrindo site estático em http://localhost:8080"
	@echo "Landing React: http://localhost:8080/landing/ (run make landing first)"
	cd site && $(PYTHON) -m http.server 8080

trajetorias:
	$(PYTHON) -c "import sys; sys.path.insert(0,'legacy/python/src'); from apura import trajetoria; trajetoria.main()" 2>/dev/null || $(PYTHON) -m apura.trajetoria

test:
	npm test

download-cases:
	npm run collect

municipios:
	$(PYTHON) scripts/selecionar_municipios.py
