# Build from the repo root: docker build -f apps/api/Dockerfile .
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile \
 && pnpm --filter @meeple-marshal/shared build \
 && pnpm --filter api build \
 && pnpm --filter api deploy --prod --legacy /out

FROM node:22-alpine
ENV NODE_ENV=production PORT=3310
# Same layout as the repo: the API finds games/ at ../../games from apps/api
WORKDIR /app/apps/api
COPY --from=build /out .
COPY --from=build /repo/apps/api/dist ./dist
# Owned by node: readable whatever the modes of the build machine's files (git does not keep them)
COPY --chown=node games /app/games
USER node
EXPOSE 3310
CMD ["node", "dist/main.js"]
