
# Stage 1: Build the NestJS application
FROM node:24-bookworm-slim AS builder

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy source code and configuration
COPY . .

# Compile TypeScript
RUN npm run build


# Stage 2: Production runtime
FROM node:24-bookworm-slim AS production

WORKDIR /app

ENV NODE_ENV=production

# Install production dependencies only
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy compiled application
COPY --from=builder /app/dist ./dist

# NestJS listens on port 3001 by default
EXPOSE 3001

CMD ["node", "dist/main.js"]
