# REST API + MCP Tool Server Demo

A self-contained TypeHuman (`.th`) microservice combining **REST endpoints** (`api.route`), **AI-agent MCP tools** (`mcp.tool`), a **FIFO queue** (`queue`), and **exact base-10 decimal pricing** (`dec()`).

## Run End-to-End

```bash
th examples/api-mcp-service/main.th
```

To run as a live HTTP server on port `3000`, uncomment `api.serve(3000)` at the bottom of `main.th`.
