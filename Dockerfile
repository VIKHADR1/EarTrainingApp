FROM node:22-alpine AS ui
WORKDIR /src
RUN corepack enable && corepack prepare pnpm@10.34.3 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY src ./src
COPY public ./public
COPY .figma/make/site.json ./.figma/make/site.json
COPY vite.config.ts tsconfig.json index.html ./
RUN pnpm typecheck && pnpm build

FROM caddy:2-alpine
COPY --from=ui /src/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile
