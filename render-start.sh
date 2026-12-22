set -eu
export SITE=":${PORT:-10000}"
export PUBLIC_ORIGIN="${RENDER_EXTERNAL_URL:-${PUBLIC_ORIGIN:?Missing public URL}}"
if [ "$PUBLIC_ORIGIN" = "https://aural-ear-training.onrender.com" ]; then
  export AURAL_FRONTEND="https://aural-practice.onrender.com"
fi
if [ -n "${AURAL_FRONTEND:-}" ]; then
  export SERVER_SERVLET_SESSION_COOKIE_SECURE=true
  export SERVER_SERVLET_SESSION_COOKIE_SAMESITE=none
  export SERVER_SERVLET_SESSION_COOKIE_PARTITIONED=true
fi
java -Xmx216m -XX:+UseSerialGC -XX:ActiveProcessorCount=1 -XX:TieredStopAtLevel=1 -jar app.jar &
api=$!
caddy run --config /app/Caddyfile --adapter caddyfile &
web=$!
trap 'kill "$api" "$web" 2>/dev/null || true' EXIT
wait -n
