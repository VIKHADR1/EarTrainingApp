# Deployment and recovery

Use the local Compose steps in README.md for a clean checkout. The production images build the Vite app and Java service in separate stages. PostgreSQL and the API stay on the internal Compose network. Use a unique random database password stored in a secret manager. The initial database password initializes an empty volume. Rotate an existing role explicitly before changing that setting.

## HTTPS

Point your hostname at a server with Docker Compose. Limit inbound access to the web ports and your administration channel. Set SITE to the hostname, PUBLIC_ORIGIN to its https URL without a trailing slash, HTTP_BIND to 0.0.0.0:80, HTTPS_BIND to 0.0.0.0:443 and COOKIE_SECURE=true. Keep the certs volume. Run `docker compose up -d --build`. [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https) handles certificates and HTTP redirects for public names. Verify the health endpoint, redirects, secure session cookies and sign-in before inviting users.

For password recovery configure MAIL_FROM, SPRING_MAIL_HOST, SPRING_MAIL_PORT, SPRING_MAIL_USERNAME and SPRING_MAIL_PASSWORD. Use a sender authorized by your provider, STARTTLS and the public origin. Test delivery and single use with a controlled mailbox. Without this configuration the app reports that mail delivery is unavailable.

## Budget

[DigitalOcean's published Basic Droplet prices](https://www.digitalocean.com/pricing/droplets) list $12/month for 2 GiB with one vCPU and $24/month for 4 GiB with two vCPUs. These are single-server estimates. Allow extra for a domain, email, backups, transfer overages and taxes. Start at 4 GiB for more room for builds and PostgreSQL. No resources were purchased or provisioned.

## PostgreSQL

Use PostgreSQL client tools matching the server. Set PGHOST, PGPORT, PGUSER, PGDATABASE and a protected password file or injected PGPASSWORD. For Compose, use a maintenance client on the database network or tunnel privately. Do not expose the database publicly.

1. Run `node scripts/database.mjs backup aural-2026-12-20.dump` with a new filename. The script writes a custom archive and lists its contents.
2. Encrypt and store backups off-host. A daily schedule with monitored failures bounds the intended data-loss window to one day.
3. Restore with `node scripts/database.mjs restore aural-2026-12-20.dump aural_restore_drill`. The target must be new and begin with aural_restore_. An existing database causes the script to stop before restore.
4. Compare migration, attempt, user and session counts with the backup source. Test login and read-only progress in isolation before routing traffic. Keep the old database until the replacement is verified. For a live cutover stop writers, set DATABASE_URL to the restored database in the API service, then restart and verify.

A local PostgreSQL 18.3 restore drill recovered one migration and all 28 attempt rows in the verification snapshot. No remote disaster recovery or server cutover was performed.
