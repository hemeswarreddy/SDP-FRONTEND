# Stage 1: Build React + Vite production bundle
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve static SPA with Nginx
FROM nginx:1.27-alpine

RUN rm -f /etc/nginx/conf.d/default.conf

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY docker/40-generate-env.sh /docker-entrypoint.d/40-generate-env.sh

RUN sed -i 's/\r$//' /docker-entrypoint.d/40-generate-env.sh /etc/nginx/conf.d/default.conf \
    && chmod +x /docker-entrypoint.d/40-generate-env.sh \
    && touch /etc/nginx/conf.d/proxy-locations.inc

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
