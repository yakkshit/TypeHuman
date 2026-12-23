FROM oven/bun:1-alpine
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile && bun run build && bun run compile
EXPOSE 8080
CMD ["./bin/th", "examples/fullstack-app/server.th"]
