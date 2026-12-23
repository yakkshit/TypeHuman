# TypeHuman Full-Stack Production App

A complete, zero-framework full-stack web application written in TypeHuman (`.th`) with:
- **Web Dashboard** (`GET /` serving `public/index.html`)
- **REST API** (`GET /api/ledger`, `POST /api/transfer`, `GET /api/mcp`)
- **Design-by-Contract** (`requires()` & `ensures()` preconditions/postconditions)
- **Exact Base-10 Math** (`dec()` — zero IEEE-754 float drift)
- **Graph Cycle Analysis** (`Graph(true).shortestPath`)
- **MCP Tool Endpoints** (`mcp.tool`) for AI agents

## Run Locally

```bash
th examples/fullstack-app/server.th
# Open http://localhost:8080
```

## Run Built-in Contract Tests

```bash
th test examples/fullstack-app/server.th
```

## Independent Production Deployment (Docker)

```bash
docker build -t typehuman-fullstack -f examples/fullstack-app/Dockerfile .
docker run -p 8080:8080 typehuman-fullstack
```
