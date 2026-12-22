# Security and boundaries

Treat browser playback, response durations and all submitted values as untrusted. Spring Security uses a synchronized CSRF token from bootstrap and rotates the HttpOnly session cookie at sign-in. The same-origin default uses SameSite=Lax. The local Compose profile disables Secure only for loopback HTTP.

The separate Render frontend uses credentialed requests with a Secure, SameSite=None, Partitioned session cookie. The API allows only the configured frontend and service origins for credentialed CORS. Keep the CSRF header on writes. Browser sessions may be separate across the static and fallback sites. Remove a trusted origin before giving up control of its hostname.

Passwords use BCrypt cost 12 and an explicit 72-byte maximum. Sign-in uses one generic error and performs a dummy comparison for unknown accounts. A signup success necessarily creates a session. Duplicate registration uses the generic denial. Password reset links expire after 30 minutes, use random tokens with only a digest stored, and arrive via configured SMTP. A password change increments the account version, revoking other sessions. No password or token belongs in logs. The application generates request IDs and audits failed authentication, request bursts and settings changes without request bodies.

Strict DTOs reject unknown properties, invalid choices, numeric enums and oversized fields. Account and IP buckets throttle authentication and grading, returning Retry-After. Only expose Caddy to the network. The API trusts forwarded headers only inside the Compose network. No cross-origin credential grants are needed. See Caddyfile for CSP, frame denial, nosniff, permissions, referrer policy and request size limit. Use TLS and private database networking. SQL uses bound parameters, authenticated user IDs and transactional locks. Restore targets must be new databases.

The audio manifest names fixed files by hash. Browser playback verifies SHA-256 before decoding. The server sends numeric audio data, so a technically skilled learner can infer pitch, extract samples or play a local recording. This app assesses practice, not exam integrity. Timings are bounded and absolute-pitch grading also checks elapsed wall time. The browser cannot award itself credit by posting correctness or changing the expected labels.

ApiTest exercises authentication, ownership, CSRF, idempotency, disabled replay, hints, benchmark isolation and validation. Review operational limitations in REVIEW.md.
