# Ho Payega Kya?

Five tiny desi games where a simple job refuses to get done. 28 levels, no sign-up, works on phone and desktop.

| Link | Game | The job | Levels |
|---|---|---|---|
| `/g/boss` | Boss, Chutti Chahiye! | Get one day of leave | 7 |
| `/g/tatkal` | Tatkal Milega Kya? | Book one ticket | 6 |
| `/g/auto` | Bhaiya, Meter Se Chaloge? | Go by meter | 5 |
| `/g/shaadi` | Shaadi Kab Karoge? | Escape the aunties | 5 |
| `/g/upi` | UPI Ho Gaya Kya? | Pay ₹10 for chai | 5 |

## Run it on your computer

Needs Node 18 or newer.

```bash
npm install
npm start        # open http://localhost:4210
npm test
```

To try it on your phone, use the same Wi-Fi and open `http://YOUR-COMPUTER-IP:4210`.

## Put it on your VPS

Follow `DEPLOYMENT_GUIDE.md`. Every push to `main` then runs the tests and deploys.

Port 4210 listens only on `127.0.0.1` in production. Run one PM2 process, not a cluster.

## Change things

- **Jokes and levels:** `public/js/games.js`
- **Link preview text:** `lib/games.js`. If you add a level, update `levels` here too.
- **Colours:** top of `public/css/style.css`
- **Preview images:** `public/img/og-*.png`, 1200×630

## What is protected

- Finish times are measured by the server with signed, single-use tokens, so edited or replayed requests are refused.
- Nothing typed by a player is ever sent to the server or shown to others, so there is nothing to moderate or inject.
- Strict Content Security Policy: no inline or third-party scripts.
- Rate limits in both Nginx and Node, 1 KB request limit, and slow connections are dropped.
- No cookies, accounts or personal data. `data/stats.json` holds totals only. Nginx's own access log does contain IP addresses, as on any site.

**What it cannot stop:** a large DDoS. See Part 10 of `DEPLOYMENT_GUIDE.md` for Cloudflare.

Fonts: Modak and Baloo 2 by Ek Type, under the SIL Open Font License (`public/fonts`).
