# STR UI

React + TypeScript frontend for the STR Assistant. Features:
- **Intake form** — ZIP code, min price, max price
- **Chat interface** — real-time streaming responses from the agent
- **Results display** — rendered Markdown with cap rate tables

## Quick Start

**Prerequisites**: [str-assistant](https://github.com/reidbryant/str-assistant) must be running on port 8081.

```bash
git clone https://github.com/reidbryant/str-ui
cd str-ui
npm install
cp env.template .env
npm run dev
```

Open: http://localhost:5173

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `5003` | Server port (production) |
| `AGENT_HOST` | `http://localhost:8081` | STR Assistant agent URL |
| `AUTH_ENABLED` | `false` | Enable SSO authentication |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start frontend + backend in dev mode |
| `npm run build` | Build for production |
| `npm start` | Run production server |
