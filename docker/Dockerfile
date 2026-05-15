FROM node:20-alpine AS build
WORKDIR /workspace

COPY tsconfig.base.json package.json package-lock.json ./
COPY packages/shared-contracts ./packages/shared-contracts
COPY packages/shared-rabbitmq ./packages/shared-rabbitmq
COPY apps/producer ./apps/producer
COPY apps/consumer ./apps/consumer
COPY apps/telegram ./apps/telegram

RUN npm ci && npm run build

RUN npm ci && npm run build && \
    test -f apps/producer/dist/main.js && \
    test -f apps/consumer/dist/main.js && \
    test -f apps/telegram/dist/main.js

FROM node:20-alpine AS runner
WORKDIR /workspace

ARG APP_NAME=producer
ENV APP_NAME=${APP_NAME}
ENV NODE_ENV=production

COPY tsconfig.base.json package.json package-lock.json ./
COPY packages/shared-contracts/package.json ./packages/shared-contracts/
COPY packages/shared-rabbitmq/package.json ./packages/shared-rabbitmq/
COPY apps/producer/package.json ./apps/producer/
COPY apps/consumer/package.json ./apps/consumer/
COPY apps/telegram/package.json ./apps/telegram/

RUN npm ci --omit=dev

COPY --from=build /workspace/packages/shared-contracts/dist ./packages/shared-contracts/dist
COPY --from=build /workspace/packages/shared-rabbitmq/dist ./packages/shared-rabbitmq/dist
COPY --from=build /workspace/apps/producer/dist ./apps/producer/dist
COPY --from=build /workspace/apps/consumer/dist ./apps/consumer/dist
COPY --from=build /workspace/apps/telegram/dist ./apps/telegram/dist

CMD ["sh", "-c", "node apps/${APP_NAME}/dist/main.js"]
