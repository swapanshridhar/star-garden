# Installing Star Garden

Star Garden keeps its data in one of three places. Pick the one that suits your home:

| | Home server (Docker or Python) | Google Sheet | This device only |
|---|---|---|---|
| Where the data is | A SQLite file on your own computer | Your own Google Drive | This browser |
| You need | An always-on computer on your Wi-Fi | A Google account | Nothing |
| Setup time | About 5 minutes | About 10 minutes | None |
| Tablet and phones in sync | Yes, on home Wi-Fi | Yes, from anywhere | No |
| Works if the internet is down | Yes (no weather) | No | Yes |
| History you can open in a spreadsheet | `days.csv` and `log.csv` | Log and Days tabs | No |
| Backups | Copy the `data` folder | Google Drive's version history | Download backup |

**The simplest rule:** open Star Garden from wherever it's saved. A home server serves the page itself, so any
screen that opens its address is connected, with nothing to type. The same goes for the Google Sheet's web app.

## Home server with Docker (recommended)

On any always-on computer with Docker (a NAS, a mini PC, a Raspberry Pi, a Linux server):

```bash
git clone https://github.com/swapanshridhar/star-garden.git
cd star-garden
docker compose up -d --build
```

Open `http://<that computer's IP address>:8080` on the tablet. The set-up guide starts by itself.

- The data is a SQLite database in `./data`, next to `docker-compose.yml`, with `days.csv` and `log.csv`
  rewritten on every save. SQLite comes with Python inside the container; nothing else to install.
- **Port 8080 already in use** on that computer (another app has it)? Choose another before starting:
  `echo STAR_GARDEN_PORT=8090 > .env`, then open `http://<that computer's IP address>:8090`. The `.env` file
  isn't in git, so updates keep it.
- To update: `git pull`, then `docker compose up -d --build`. The data folder is kept.
- Moving from another computer? Copy its `data` folder here first, then `sudo chown -R 10001:10001 data`.
- It needs about 30 MB of memory and almost no CPU.

## Home server with Python (no Docker)

Python 3.9 or newer, nothing to install:

```bash
python3 build.py
python3 server/server.py
```

It prints the address to open on the tablet, such as `http://192.168.1.20:8080` (and on a Mac,
`http://your-mac.local:8080`, which keeps working when the Mac gets a new IP address). Data is in `./data`.

- **Keep it running on a Mac**, starting at login: `sh server/mac-autostart.sh install`
  (`uninstall` removes it). Let the Mac stay awake when the display is off, or the tablet loses the page.
- **Debian or Ubuntu** (a Proxmox LXC container, a Raspberry Pi, a VM): copy the folder over, then
  `sudo sh server/install-linux.sh`. It installs to `/opt/star-garden` as a locked-down service that starts at
  boot. Run it again after copying a newer version; the data is kept. Logs: `journalctl -u star-garden -f`.
- **Proxmox:** a Debian 12 LXC container is plenty: 1 core, 512 MB memory, 4 GB disk, unprivileged, start at
  boot. Don't install it on a firewall box (pfSense, OPNsense) itself.

### After it's running

1. Reserve the computer's IP address on your router (DHCP reservation), so the address never changes. A local
   DNS name such as `stars.home.arpa` is even nicer.
2. Open the address on the tablet and each phone. In the Grown-up corner, **Saving and backup → Add another
   screen** shows a QR code to scan.
3. Keep it on your home network: don't forward the port to the internet. To use it away from home, use a VPN
   such as WireGuard or Tailscale.
4. The history as a spreadsheet: `http://<server>:8080/days.csv?token=<token>` (or `log.csv`). The token is in
   `data/token.txt`.

## Google Sheet

1. Create a new Google Sheet, for example "Star Garden".
2. Open **Extensions → Apps Script**.
3. Replace the contents of `Code.gs` with `apps-script/Code.gs` from this repository.
4. Add an HTML file named exactly `Index` (**+ → HTML**) and paste in `apps-script/Index.html`.
5. In the function menu choose **setup** and press **Run**. Approve the permissions. Google warns that the app
   isn't verified because it's your own script: choose Advanced → Go to project.
6. **Deploy → New deployment → Web app.** Execute as: **Me**. Who has access: **Only myself**.
7. Open the web app address on the tablet, signed in to the same Google account, and add it to the home screen.
   Phones: the same address and the same Google account (the Grown-up corner shows it as a QR code).

The Sheet gets three tabs: **State** (the app's data; don't edit it), **Log** (one row per tick, mood, reading
and reward) and **Days** (one row per child per day).

### The page hosted elsewhere, saving to the Sheet

Use this if the tablet shouldn't be signed in to your Google account.

1. Do steps 1–5 above, then deploy with Who has access: **Anyone**.
2. Host `dist/index.html` (made by `python3 build.py`) on any web host.
3. In the Sheet choose **Star Garden → Show connection token**.
4. In Star Garden's set-up guide (or Grown-up corner → Saving and backup), paste the web app address and the
   token and press **Connect**. It checks the connection before saving. Other screens can then scan the QR code.

Anyone with both the address and the token can read and change the data, so keep the token private.

## This device only

To try it out: `python3 build.py`, then open `dist/index.html` in a browser, or host that one file anywhere.
Everything is kept in that browser. Add it to the home screen (some browsers clear data from sites you haven't
visited for a while), and download a backup now and then from the Grown-up corner. You can connect a Sheet or a
home server later without losing anything.

## Moving data between copies

Grown-up corner → Saving and backup → **Download backup** (or **Copy backup**) on the old copy. On the new one,
paste it into the same box and press **Restore pasted backup**. The backup holds every child, star, sticker,
badge, reward and setting.

## Wall tablet

- Grown-up corner → Screen and sound → **This is a wall-mounted screen**, then set the sleep and wake times.
- If the screen still goes dark, set the tablet's auto-lock to Never. Not every browser lets a page keep the
  screen on.
- Lock the tablet to Star Garden: Guided Access on iPad (Settings → Accessibility), or screen pinning on Android.
- Full screen: Grown-up corner → Screen and sound → **Full screen on this screen** (shown once wall mode is on).
  Browsers only allow full screen after a tap, so the first tap fills the screen, and again after a reload. It's
  kept per screen, so phones aren't affected.
- Installing it as an app: browsers offer **Install** only for a secure (`https://`) address. On a plain
  `http://` home address you can still use **Add to Home screen**, which makes a shortcut that opens in the
  browser. For a real app window, serve the home server over HTTPS: see [HTTPS at home](#https-at-home).
- A touch monitor with a small computer works as well as a tablet: for example a 24-inch touch monitor on a wall
  arm with a Raspberry Pi 5 running Android or a Linux kiosk browser. Mount the middle of the screen at about the
  child's eye level (around 90–110 cm for ages 3 to 5).
- Landscape shows the day in columns; a phone in portrait shows one column.

## HTTPS at home

You only need this to **install Star Garden as an app** (its own window, no address bar, its own icon). Browsers
offer "Install" only for a secure `https://` address with a certificate they trust. Everything else works on
plain `http://`.

From easiest:

1. **Skip it.** On a plain `http://` address, use the browser's *Add to Home screen* for a shortcut, then turn on
   Grown-up corner → Screen and sound → **Full screen on this screen**. On a wall screen, that looks almost the
   same as an installed app.
2. **The Google Sheet option.** Its address is already `https://`, so it installs as an app as it is.
3. **Tailscale** (free for families). Install Tailscale on the computer running Star Garden and on each tablet
   and phone. In the Tailscale admin console, turn on MagicDNS and HTTPS certificates, then on the computer run:

   ```bash
   tailscale serve --bg 8080
   ```

   Star Garden is then at `https://<computer-name>.<your-tailnet>.ts.net`, with a real certificate, on every
   device in your Tailscale network, at home or away. Nothing is opened to the internet.
4. **Your own domain and a reverse proxy.** If you own a domain, a reverse proxy such as Caddy can get a real
   certificate for a name like `stars.example.com` through your DNS provider (the DNS challenge), without opening
   any port to the internet. Point that name at the proxy's address on your home network (a DNS entry on your
   router, or Pi-hole/AdGuard), and have the proxy pass requests to `http://<star-garden-computer>:8080`. A
   Caddyfile for that looks like:

   ```
   stars.example.com {
       tls {
           dns cloudflare {env.CLOUDFLARE_API_TOKEN}
       }
       reverse_proxy 192.168.1.20:8080
   }
   ```

   (This needs a Caddy build with your DNS provider's plugin. Use your own name, provider and address.)

**Why not a self-signed certificate?** Browsers don't trust one until its certificate authority is installed on
every tablet and phone by hand, and until then they show a warning and won't install the app. That's more work
than any of the options above.
