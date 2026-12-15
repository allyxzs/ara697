.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara697 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara697 demo

grafico:
	./bin/ara697 grafico > assets/grafico.svg

serve:
	./bin/ara697 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara697 grafico > /tmp/ara697-grafico-check.svg
	diff assets/grafico.svg /tmp/ara697-grafico-check.svg
	./bin/ara697 demo > /dev/null
	./bin/ara697 delegar exemplo/delegacao.json > /dev/null

clean:
	rm -rf node_modules dist coverage
