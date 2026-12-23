FROM node:24-bookworm-slim AS base
WORKDIR /app
COPY package.json bot.mjs config.mjs network.mjs post.mjs ./
USER node

FROM base AS tests
COPY test.mjs ./
RUN node --check bot.mjs && node --test test.mjs && touch /tmp/passed

FROM base
USER root
COPY --from=tests /tmp/passed /app/.tested
RUN mkdir -p /app/data && chown node:node /app/data
USER node
CMD ["node", "bot.mjs"]
