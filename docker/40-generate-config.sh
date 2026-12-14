#!/bin/sh
# Generates /config.js from environment variables at container start (same image for dev and prod).
set -eu
cat > /tmp/config.js <<CONFIG
window.__TABORAPP_CONFIG__ = {
  keycloakUrl: "${KEYCLOAK_URL:-http://localhost/auth}",
  realm: "${KEYCLOAK_REALM:-taborapp}",
  clientId: "${KEYCLOAK_CLIENT_ID:-taborapp-frontend}",
  apiBaseUrl: "${API_BASE_URL:-}"
};
CONFIG
echo "generated /tmp/config.js"
