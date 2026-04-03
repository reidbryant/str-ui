.PHONY: dev local clean

dev:
	npm ci && npm run dev

local:
	npm ci && npm run build && npm start

clean:
	rm -rf node_modules dist
