FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci

# Prisma needs schema to generate
COPY prisma ./prisma
RUN npx prisma generate

# Build Nest
COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/dist ./dist
COPY prisma ./prisma
COPY package*.json ./
COPY docker-entrypoint.sh /usr/local/bin/entry.sh
RUN chmod +x /usr/local/bin/entry.sh

EXPOSE 4000
CMD ["/usr/local/bin/entry.sh"]