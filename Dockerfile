FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
COPY assets ./assets
COPY peepers.config.example.yaml ./

RUN npm run build && npm prune --omit=dev

EXPOSE 4173

VOLUME ["/app/data"]

CMD ["sh", "-c", "node dist/cli.js dashboard --host 0.0.0.0 --port ${PORT:-4173}"]
