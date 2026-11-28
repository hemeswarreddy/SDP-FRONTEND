#!/bin/sh
set -eu

ENV_FILE="/usr/share/nginx/html/env.js"
PROXY_INC="/etc/nginx/conf.d/proxy-locations.inc"

API_URL="${VITE_API_GATEWAY_URL:-http://localhost:2029}"
AUTH_URL="${VITE_AUTH_SERVICE_URL:-$API_URL}"
PROXY_TARGET="${NGINX_PROXY_TARGET:-}"
PROXY_TARGET="${PROXY_TARGET%/}"

if [ -n "$PROXY_TARGET" ]; then
  USE_PROXY="${VITE_USE_PROXY:-true}"
  cat > "$PROXY_INC" <<EOF
location ~ ^/(auth|profile|job|application)(/.*)?$ {
    proxy_pass ${PROXY_TARGET};
    proxy_http_version 1.1;
    proxy_ssl_server_name on;
    proxy_set_header Host \$proxy_host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
}
EOF
else
  USE_PROXY="${VITE_USE_PROXY:-false}"
  : > "$PROXY_INC"
fi

cat > "$ENV_FILE" <<EOF
window.__ENV__ = {
  VITE_API_GATEWAY_URL: "${API_URL}",
  VITE_AUTH_SERVICE_URL: "${AUTH_URL}",
  VITE_USE_PROXY: "${USE_PROXY}"
};
EOF
