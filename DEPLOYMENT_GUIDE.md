# Ho Payega Kya? — Complete Deployment Guide
### Site and API: hopayega.prahladsingh.in

This one is simpler than your other projects. Worth reading Part 0 before starting:

- **One app, one domain.** The same Express server gives the pages and the API, so there is no separate `api.` subdomain and no frontend build step.
- **No MongoDB, no Redis.** It only stores totals (plays, wins, finish times) in `data/stats.json`. That file is not in Git, so deploys never touch it.
- **Run exactly one PM2 process.** Totals and used tokens live in that process's memory. Don't switch it to cluster mode.
- **Nginx serves `/js`, `/css`, `/fonts` and `/img` straight from disk** and proxies everything else to Node.
- **The server refuses to start in production** if `RUN_SECRET` is missing or weak, or `PUBLIC_URL` is not an `https://` address. That is on purpose.

Ports already used in your Clipboard Cloud guide: `3000`, `4005`, `5000` to `5008`. This app uses **`4210`**. Confirm it is free:

```bash
sudo lsof -i :4210
```

Must print nothing. If something is there, pick another port and change it in three places: `.env`, `deploy/nginx.conf` (twice) and `.github/workflows/deploy.yml` (the last line).

---

# PART 1 — Push the project to GitHub

On your **own computer**, unzip `ho-payega-kya.zip`. Create an empty GitHub repo called `ho-payega-kya` (no README), then:

```bash
cd ho-payega-kya
git init -b main
git add .
git commit -m "Ho Payega Kya: first version"
git remote add origin https://github.com/PrahladWebDev/ho-payega-kya.git
git push -u origin main
```

The first GitHub Actions run will fail at the **deploy** step, because the VPS isn't ready yet. That's expected. The **test** step should be green.

---

# PART 2 — Get the project onto the VPS

```bash
ssh prahlad@50.6.44.245
```

Everything from here runs on the VPS.

```bash
node -v
```

Must be `v18` or higher. Then:

```bash
sudo mkdir -p /var/www/projects
sudo chown prahlad:prahlad /var/www/projects

cd /var/www/projects
git clone https://github.com/PrahladWebDev/ho-payega-kya.git hopayega
cd hopayega
npm ci --omit=dev
```

The folder must be called `hopayega`, because the Nginx config and the workflow use that path. If the repo is private, clone it the same way you do your other private repos, so that `git pull` works without asking for a password.

CHECK:

```bash
ls -a /var/www/projects/hopayega
```

Should show `server.js`, `public`, `lib`, `deploy`, `data`, `.env.example` and `node_modules`.

---

# PART 3 — The complete .env file

This creates the file with a fresh random secret already filled in:

```bash
cd /var/www/projects/hopayega
cat > .env <<EOF
NODE_ENV=production
PORT=4210
PUBLIC_URL=https://hopayega.prahladsingh.in
RUN_SECRET=$(openssl rand -hex 32)
EOF
chmod 600 .env
```

CHECK:

```bash
grep -c . .env
grep -E '^RUN_SECRET=[0-9a-f]{64}$' .env > /dev/null && echo "secret OK"
```

Should print `4` and `secret OK`.

`PUBLIC_URL` must be exactly your live address, with `https://` and no slash at the end. X and WhatsApp link previews depend on it.

---

# PART 4 — Start it with PM2

```bash
cd /var/www/projects/hopayega
pm2 start deploy/ecosystem.config.cjs
pm2 save
```

If you have never run `pm2 startup` on this VPS, run it now and then run the `sudo env PATH=...` command it prints.

`127.0.0.1` in the commands below is correct: it means "this server", and only you use it. Visitors always use `https://hopayega.prahladsingh.in`.

CHECK:

```bash
pm2 logs ho-payega-kya --lines 10 --nostream
curl http://127.0.0.1:4210/api/health
```

The log should say `Ho Payega Kya? is running.` and `Shared links use https://hopayega.prahladsingh.in`, and curl should return `{"ok":true}`.

---

# PART 5 — DNS

At your domain registrar for `prahladsingh.in`, add one A record:

| Type | Host | Value |
|---|---|---|
| A | hopayega | 50.6.44.245 |

CHECK:

```bash
dig +short hopayega.prahladsingh.in
```

Should print `50.6.44.245`. Wait for this before Part 7, or SSL will fail.

---

# PART 6 — Nginx

The config is already in the project, so just copy it:

```bash
sudo cp /var/www/projects/hopayega/deploy/nginx.conf /etc/nginx/sites-available/hopayega.prahladsingh.in
sudo ln -s /etc/nginx/sites-available/hopayega.prahladsingh.in /etc/nginx/sites-enabled/
sudo nginx -t
```

Only if that says `test is successful`:

```bash
sudo systemctl reload nginx
```

CHECK:

```bash
curl -I http://hopayega.prahladsingh.in
curl -I http://hopayega.prahladsingh.in/js/app.js
```

Both should be `200 OK`. If only the second one fails with `403`, Nginx can't read the folder. Run `chmod -R a+rX /var/www/projects/hopayega/public`.

Don't judge the page in your browser yet: in production mode it expects HTTPS, so it looks broken over plain `http://`.

---

# PART 7 — SSL

```bash
sudo certbot --nginx -d hopayega.prahladsingh.in
```

Choose **redirect** if it asks about HTTP traffic.

CHECK:

```bash
curl -I https://hopayega.prahladsingh.in
curl -I http://hopayega.prahladsingh.in
```

First: `200`. Second: `301` to the `https://` address.

Certbot edits the live Nginx file. Don't copy `deploy/nginx.conf` over it again later, or you'll remove the SSL lines. If you ever do, run the certbot command again.

---

# PART 8 — CI/CD

In this repo on GitHub, open Settings → Secrets and variables → Actions and add the same four secrets as your other projects:

| Secret | Value |
|---|---|
| `VPS_HOST` | `50.6.44.245` |
| `VPS_USER` | `prahlad` |
| `VPS_SSH_KEY` | private key contents (`cat ~/.ssh/prahladsingh_deploy`) |
| `VPS_PORT` | `22` |

Paste the key only into that GitHub box, nowhere else.

Now open the **Actions** tab, pick the failed first run and press **Re-run failed jobs**. It should turn green.

From now on, every push to `main` runs the tests, then pulls, installs, reloads PM2 and checks `/api/health`. If a test fails, nothing is deployed. No sudo rule is needed, because this workflow never reloads Nginx.

---

# PART 9 — End-to-end test

1. Open `https://hopayega.prahladsingh.in` on your phone. The five signs load.
2. Play one full game. The result screen shows your time.
3. Check that it was counted:
   ```bash
   curl https://hopayega.prahladsingh.in/api/stats
   ```
   That game should show at least 1 play and 1 win. The public address can be up to 15 seconds behind.
4. Open `https://hopayega.prahladsingh.in/r/boss/95`. It should say a friend did it in 1m 35s.
5. Send that link to yourself on WhatsApp. The preview should show the boss picture.
6. Wait 15 seconds, run `pm2 restart ho-payega-kya`, then check `/api/stats` again. The numbers must still be there.
7. Push a small change, such as one joke in `public/js/games.js`. Confirm Actions is green and the joke changes on the site. Browsers may keep the old file for 5 minutes.

---

# PART 10 — Cloudflare (optional, for launch day)

The built-in rate limits handle normal abuse, but only something in front of the VPS can absorb a large DDoS.

**Think before doing this:** Cloudflare's free plan needs the nameservers of the whole `prahladsingh.in` domain, so **every project on it is affected**, not only this one. Do it on a quiet day, not an hour before you post.

1. Add `prahladsingh.in` to Cloudflare and compare the imported DNS records with your registrar, one by one. Email records (MX, TXT) matter too.
2. Set every record to **DNS only** (grey cloud) first, then change the nameservers. All your sites should keep working as before.
3. Set SSL/TLS mode to **Full (strict)**.
4. Tell Nginx how to see visitors' real IPs. Without this, everyone looks like a few Cloudflare addresses and real players get blocked:
   ```bash
   (curl -fsS https://www.cloudflare.com/ips-v4; echo; curl -fsS https://www.cloudflare.com/ips-v6; echo) \
     | sed -n 's/^\([0-9a-f.:]*\/[0-9]*\)$/set_real_ip_from \1;/p' > /tmp/cloudflare.conf
   echo 'real_ip_header CF-Connecting-IP;' >> /tmp/cloudflare.conf
   cat /tmp/cloudflare.conf
   ```
   It should list about 20 `set_real_ip_from` lines. Then:
   ```bash
   sudo cp /tmp/cloudflare.conf /etc/nginx/conf.d/cloudflare.conf
   sudo nginx -t && sudo systemctl reload nginx
   ```
5. Switch only the `hopayega` record to **Proxied** (orange cloud) and repeat Part 9.

---

## If something breaks, check in this order

1. **`pm2 logs ho-payega-kya --lines 50`.** `Not starting:` means `.env` is wrong, and the next lines say which value. Fix it, then run `pm2 restart ho-payega-kya`.
2. **502 Bad Gateway:** Node isn't running or is on another port. Run `curl http://127.0.0.1:4210/api/health`.
3. **Page loads without colours or buttons:** you're on `http://`, or Nginx can't read `public/`. See the checks in Parts 6 and 7.
4. **429 errors for normal players:** the rate limit is too tight, or you turned on Cloudflare without step 4 of Part 10.
5. **Link preview has no picture:** check `PUBLIC_URL` in `.env`, then restart. X keeps old previews for a while, so test with a different number, like `/r/boss/96`.
6. **Actions says `pm2: command not found`:** Node was installed with nvm, which isn't loaded over SSH. Use the same fix as your other projects, or add `. ~/.nvm/nvm.sh` as the first line of the workflow's script.
7. **Actions stops at `git pull`:** someone edited a file on the VPS. Run `git status` there to see which one.
8. **`sudo nginx -t`** — is the config still valid?

## Roll back a bad deploy

On your own computer:

```bash
git revert HEAD
git push
```

Actions deploys the previous version. Your stats are not affected.
