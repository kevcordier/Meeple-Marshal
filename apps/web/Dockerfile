# Build from the repo root: docker build -f apps/web/Dockerfile .
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile \
 && pnpm --filter @meeple-marshal/shared build \
 && pnpm --filter web build \
 && pnpm --filter web deploy --prod --legacy /out

FROM node:22-alpine
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build /out .
COPY --from=build /repo/apps/web/build ./build
USER node
EXPOSE 3000
CMD ["node", "build"]
