# Visitor counter

https://tourbarcelona.live counts how often the game is opened and ridden. It keeps one number for each day, event and kind of device, and nothing about anybody: no cookies, no addresses, no log of visits. An address is only used for the moment of the rate limit.

- **Figures:** open https://tourbarcelona.live/count. Any user name; the password is the Worker's secret `STATS_PASSWORD`. Without the secret the counter counts but shows the figures to nobody.
- **Files:** `deploy/counter.js` takes the counts and keeps them in the Durable Object `Tally` (SQLite). `deploy/counter-page.js` draws the figures. `tools/count.mjs` is the part in the game's page.
- **Where it counts:** only on a page that `deploy/stamp.mjs` has made ready for the Worker, never on localhost, never for robot browsers. A copy of the game on another host asks for nothing.
- **What a visit is:** one opening of the page. Reloads are left out. A day is a day in Barcelona.
- **Set or change the password:** `npx wrangler secret put STATS_PASSWORD`, in `deploy/`.
- **Check:** `node --test tools/counter.test.mjs` runs the real Worker on this computer.

Counts can be faked by somebody who sets out to do it, so read them as a good estimate.
