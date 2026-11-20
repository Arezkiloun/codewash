# One entry point for the project. Run `make` to list the targets.
# Without make (Windows): use the npm commands listed in the README.

.DEFAULT_GOAL := help
.PHONY: help install play desktop exe test test-watch coverage lint format check metrics clean

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  make %-11s %s\n", $$1, $$2}'

install: ## Install the dependencies (checks the Node version first)
	./scripts/setup.sh

play: node_modules ## Play in the browser (http://localhost:5173)
	npm run dev

desktop: node_modules ## Play in the desktop window
	npm run electron:dev

exe: node_modules ## Build the Windows portable exe in release/
	npm run electron:build

test: node_modules ## Run the tests and print the summary
	npm test

test-watch: node_modules ## Run the tests again on every change
	npm run test:watch

coverage: node_modules ## Tests with coverage, report in coverage/index.html
	npm run coverage

lint: node_modules ## Check the code with ESLint
	npm run lint

format: node_modules ## Format every file with Prettier
	npm run format

check: node_modules ## Everything the CI checks: lint, format, coverage, build
	npm run check

metrics: node_modules ## Size, complexity and assets, written to reports/
	npm run metrics

clean: ## Remove the build outputs and reports
	rm -rf dist release coverage reports

# Installs the dependencies on a fresh clone, or when package-lock.json changed
node_modules: package-lock.json
	./scripts/setup.sh
	@touch node_modules
