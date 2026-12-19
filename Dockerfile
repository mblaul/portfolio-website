FROM oven/bun:1.4 AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY patches ./patches
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM oven/bun:1.4 AS runtime
WORKDIR /app
ENV NODE_ENV=production \
	PORT=3000 \
	CONTACT_DATABASE_PATH=/app/data/contact.sqlite
COPY package.json bun.lock ./
COPY patches ./patches
RUN bun install --frozen-lockfile --production
COPY --from=build /app/build ./build
COPY scripts ./scripts
COPY src/lib ./src/lib
RUN mkdir -p /app/data && chown -R bun:bun /app/data
USER bun
EXPOSE 3000
CMD ["bun", "build/index.js"]
