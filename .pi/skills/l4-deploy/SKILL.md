---
name: l4-deploy
description: "Trigger: publica, despliega, sube el juego, rollback or revisa el VPS for La Cuarta. Deploy the static Vite build and the ranking container to the owner's VPS behind Caddy at l4.ld9.dev, with versions, backup and rollback."
metadata:
  author: LCubero
  origin: adapted-portable
  upstream: cnp cnp-deploy (owner's skill)
---

## Activation Contract

Use only when the owner asks to inspect the VPS for this game or explicitly asks to deploy, publish or roll it back. Never start a deploy on your own.

## Connect

- Use only the owner's SSH alias: `ssh -o BatchMode=yes -o ConnectTimeout=15 vps2 '<command>'`, and `scp` with the same alias. Never read, name or copy SSH keys or SSH config.
- Never write hosts, IPs, tokens, keys or emails into tracked files.
- The Caddy stack runbook lives in the owner's infrastructure repository: read it only, never edit it from here.

## Authorization

- Read-only inspection (`ls /srv/sites`, `df`, reading the Caddyfile without secrets) needs no extra approval. Never print environment files or tokens.
- Ask the owner first, every time, before: any write or deletion under `/srv/sites/`, any Caddyfile edit, any Cloudflare change.

## Target

- `https://l4.ld9.dev/`. Live since 2026-12-22 with its Caddy block in place: a normal release only swaps the site folder (steps 1-4, 7 and 8). The rollback below was rehearsed on 2026-12-23.
- Source: `dist/` from a clean committed tree. Site folder: `/srv/sites/l4`, owned by the SSH user. `/srv/sites` belongs to root: create or rename entries there with `sudo -n`. Caddy mounts it read-only.
- Ranking: container `l4-ranking` on the external Docker network `web`, no published ports, sources in `/srv/stacks/l4-ranking`, database in the named volume `l4-ranking_data`. Caddy sends it `/api/*`. The game works without it.
- Cloudflare proxies the site: Caddy must pass `CF-Connecting-IP` as `X-Forwarded-For` to the ranking, or every visitor shares one rate limit.
- Keep `X-Robots-Tag "noindex, nofollow"` until the owner decides to make the game public in search.

## Steps

0. Version: `docs/versiones.md` owns the rules. The number in `package.json` and its section in `CHANGELOG.md` change before building.
1. Build: run the project's tests and production build. Stop on any failure. Record the commit hash. `dist/version.json` must carry the new number.
2. Check the bundle: no source maps, editable originals (`.blend`, `.sculta`, `.psd`), secrets or absolute local paths. JS, CSS, WASM, GLB, textures and audio have hashed names. Report transferred size.
3. Serve `dist/` locally and play one full shot with each profile in `.playwright/`: no console errors, no requests outside the site. These headless profiles render WebGL in software: use them for behavior and layout, never to judge frame rate.
4. Ask the owner. Then `sudo -n install -d -o <user> -g <user> -m 755 /srv/sites/l4.new`, upload the contents of `dist/`, and on the server `sudo -n mv l4 l4.bak-<stamp>` (skip on the first deploy) and `sudo -n mv l4.new l4`.
5. Caddy (first deploy or when it changes; ask first). The `l4.ld9.dev` block needs:
   - `root * /srv/sites/l4`, `file_server`, the shared security headers, `X-Frame-Options "DENY"` and `X-Robots-Tag`.
   - `encode zstd gzip`, unless the shared configuration already provides it.
   - `Cache-Control "public, max-age=31536000, immutable"` for `/assets/*` only; `no-cache` for everything else.
   - A CSP that starts from `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`. Remove any source the build does not need. Never add `'unsafe-eval'`.
   - Missing files return 404, never `index.html`: a missing WASM or GLB must fail visibly.
   - `handle /api/*` with the ranking proxy, and the static site in a second `handle`.
   - `@direct not remote_ip <Cloudflare ranges>` and `respond @direct 403` inside each `handle` (outside, it never runs). Update the ranges from <https://www.cloudflare.com/ips/> if visitors get 403.
6. Edit Caddy safely: back up the Caddyfile (`Caddyfile.bak-<stamp>-<reason>`), overwrite it in place (`cat new | tee Caddyfile`, never `mv` or `scp`), run `docker exec caddy-caddy-1 caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile`. Restore the backup if it fails; otherwise `caddy reload` with the same arguments. Never restart.
7. Verify live:
   - `/` returns 200 and `/assets/missing.wasm` returns 404.
   - WASM is `application/wasm` and arrives compressed; GLB is `model/gltf-binary`; hashed assets are immutable; HTML is not.
   - HSTS, `nosniff`, CSP and `X-Robots-Tag` are present, with no CSP violation in the console.
   - A full shot works at desktop, mobile portrait and mobile landscape, and the owner tries it on a real phone.
   - `https://ld9.dev/` and `https://cnp.ld9.dev/` respond as they did before the deploy.
8. Record the commit, time and result in `docs/repo-harness/current-state.md` and `CHANGELOG.md`, without hosts or secrets.

9. After the live check, tag the deployed commit `v<version>`, push the tag and create the GitHub release from its changelog section.

## Ranking container

Only when `server/` changed; before the game, and still accepting the previous game version.

1. Back up the database: `docker exec l4-ranking node -e "new (require('node:sqlite').DatabaseSync)('/data/ranking.sqlite').exec(\"VACUUM INTO '/data/backup-<stamp>.sqlite'\")"`. Keep three.
2. Upload `server/` without tests to `/srv/stacks/l4-ranking`, then `L4_VERSION=<commit> docker compose up -d --build`.
3. Check from inside the network that `GET /api/ranking?period=all` answers, then live. Remove any test player you created.
4. Rollback: `L4_VERSION=<previous commit> docker compose up -d --no-build`; the previous image stays on the server. Never use `down -v`: it deletes the database.
5. Moderation: `docker exec l4-ranking node admin.js list | rename ID "Apodo" | delete ID`. Ask the owner before renaming or deleting real players.

## Rollback

`sudo -n mv l4 l4.bad-<stamp>` and the latest `l4.bak-*` back to `l4`. Caddy needs no reload. For a broken Caddyfile, restore its latest backup, validate and reload.

## Rules

- Backup stamps are UTC (`date -u +%Y%m%d-%H%M%S`). Record deploy times in Costa Rica time (UTC-6).
- Aim to keep 3 `l4.bak-*` folders. Propose the oldest ones for deletion and wait for approval. Never touch another site's folders.
- The game is static files only: no secrets in the bundle. The ranking is its only container and publishes no ports.
