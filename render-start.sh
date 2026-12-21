set -eu
export SITE=":${PORT:-10000}"
export PUBLIC_ORIGIN="${RENDER_EXTERNAL_URL:-${PUBLIC_ORIGIN:?Missing public URL}}"
java -Xmx216m -XX:+UseSerialGC -XX:ActiveProcessorCount=1 -XX:TieredStopAtLevel=1 -jar app.jar &
api=$!
caddy run --config /app/Caddyfile --adapter caddyfile &
web=$!
trap 'kill "$api" "$web" 2>/dev/null || true' EXIT
wait -n
