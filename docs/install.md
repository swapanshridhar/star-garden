# Installing Star Garden

Three ways, easiest first. Start with the first: you can move to either of the others later without losing
anything (the set-up guide and Grown-up corner → Saving and backup handle the move).

| | 1. Just open it | 2. Add your phones: a Google Sheet | 3. Keep it all at home: a home server |
|---|---|---|---|
| Setup | None | About 5 minutes | About 5 minutes |
| You need | A tablet or phone | A Google account | A computer that stays on (NAS, mini PC, Raspberry Pi) |
| Tablet and phones in sync | No: each screen on its own | Yes, from anywhere | Yes, on home Wi-Fi |
| Where the data is | In that screen's browser | Your own Google Drive | A SQLite file on your own computer |
| Installs as an app | Yes | Yes | Only with [HTTPS at home](#https-at-home) |
| Works if the internet is down | Yes | Shows the last copy; saves when it's back | Yes (no weather) |
| History you can open in a spreadsheet | No | Log and Days tabs | `days.csv` and `log.csv` |
| Backups | Download backup | Google Drive's version history | Copy the `data` folder |

## 1. Just open it

On the phone, tablet or laptop the children will use, open
**[swapanshridhar.github.io/star-garden/start](https://swapanshridhar.github.io/star-garden/start/)** (or scan the QR
code on it from another screen). It shows these steps for the device and browser you're on, and opens
[Star Garden](https://swapanshridhar.github.io/star-garden/app/). To send the steps to someone, send them the
same link.

- **iPad or iPhone:** Share → **Add to Home Screen** (under *View More* on iOS 26) → **Add**, then open it from the new icon and set it up
  there. In Safari, Share may be inside •••; in Chrome it's at the top right (or in its ••• menu); in other browsers, in the menu. Do
  this first: on Apple devices the Home Screen copy keeps its own data, apart from the browser's, so anything set
  up in the browser stays behind. The set-up guide says so too.
- **Android (Chrome):** tap **Install** when Star Garden offers it, or ⋮ menu → **Add to Home screen** (or
  *Install app*). **Firefox:** ⋮ → **More** → **Add to Home screen**. **Samsung Internet:** the install icon in
  the address bar, or ⋮ at the bottom right (☰ on older versions) → **Add page to** → **Home screen**. Grown-up corner → Screen and sound also has an **Install** button.
- **Laptop or computer:** **Install** in Chrome or Edge (or the install icon at the end of the address bar), or
  **File → Add to Dock** in Safari on a Mac (do this before setting up, for the same reason as on an iPad).
  Firefox can't install it; it works the same in a tab.

Installed, it opens even without the internet, and updates itself the next time it's online. Everything is kept in
that screen's browser, and the children's data isn't sent anywhere: GitHub only serves the page. That screen holds the only copy,
so keep a backup somewhere else:

- **Every two weeks** (or every week, if you tick *Offer a backup every week* in Grown-up corner → Saving and
  backup), the top of the Grown-up corner offers **Save a backup now**. On a phone or tablet it opens the share
  sheet: choose *Save to Files*, Drive, or send it to yourself. Browsers don't let a page save files on its own,
  so it's one tap each time.
- **To restore on a new or reset phone or tablet:** the set-up guide's first page has **Restore from a backup**.
  Pick the file and everything comes back. A backup sent by email needs saving to Files or Drive first.
- **To restore on a screen already in use:** Saving and backup → **Restore from a backup file**, then pick the
  file. It asks before replacing anything.
- A phone that's lost or reset, a deleted Home Screen icon, or cleared browsing data takes the screen's copy with
  it, so the backup is what brings the stars back.

**Your own copy instead:** `python3 build.py` writes `dist/` (the page, its icons, `manifest.webmanifest` and
`sw.js`). Put those files on any web host with an `https://` address.

## 2. Add your phones: a Google Sheet

The children and stars are kept in a Google Sheet in your own Drive, so the tablet and every phone show the same
thing, from anywhere. You keep using the copy from step 1; the Sheet only stores the data.

1. **Make a Sheet.** Open [sheets.new](https://sheets.new) and name it, for example, "Star Garden".
2. **Add the script.** Choose **Extensions → Apps Script**. Delete what's in the editor, paste in all of
   [`apps-script/Code.gs`](../apps-script/Code.gs) (on GitHub: the copy button at the top of the file), and press
   **Save** (💾).
3. **Set it up.** Go back to the Sheet's tab and reload it. A **Star Garden** menu appears after a few seconds.
   Choose **Star Garden → Set up this Sheet**. Google asks you to allow it:
   - **Continue**, then choose your account.
   - "Google hasn't verified this app" is normal: it's your own script, not a published app. Choose
     **Advanced → Go to … (unsafe)**.
   - It asks only for this one Sheet, and to show its menu and windows. Tick both boxes (or **Select all**), then
     **Continue**. Leave one unticked and saving, or the Connect a screen window, won't work.

   It adds three tabs: **State** (the data; don't edit it), **Log** and **Days**.
4. **Put it online.** Back in Apps Script: **Deploy → New deployment**. Next to *Select type*, click ⚙ →
   **Web app**. Set *Execute as:* **Me** and *Who has access:* **Anyone**, then **Deploy** (allow it again if
   asked). "Anyone" lets your screens reach it without signing in to Google; every request still needs the Sheet's
   secret token, which only your link has. Then press **Copy** under *Web app URL*: the next step asks for it.
5. **Connect the tablet.** In the Sheet: **Star Garden → Connect a screen**. The first time, it asks for the web
   app's address: paste the URL you copied (it's also under Deploy → Manage deployments). Open the link it makes
   on the tablet (send it to yourself, or copy it). Star Garden asks before it connects. If the Sheet is new, the
   tablet's children and stars move into it.
6. **Add the phones.** On the tablet: Grown-up corner → Saving and backup → **Add another screen**. Scan the QR
   code with each phone's camera, open it, and install it there too.

Screens check for each other's changes every minute, and straight away when they're opened.

**Updating the script later:** paste the new `Code.gs` over the old one and save, then **Deploy → Manage
deployments → ✏️ → Version: New version → Deploy**. The address stays the same, so the screens carry on.

### Privacy and limits with a Sheet

- **Where the data is:** in your own Sheet, in your Google account. Google stores it under its usual terms, like
  your other Drive files; Star Garden never sees it. The web app answers anyone with its address *and* its secret
  token, which only the Connect link and the QR code carry, so share those only with your family.
- **Two screens at once:** a save names the copy it started from. If another screen saved first, the Sheet sends
  back its newer copy and the screen merges the two, so ticks on the tablet and a phone at the same moment both
  stay. Saves are taken one at a time.
- **How long it lasts:** the **State** tab holds the app's data, about the last 120 days (older days are folded
  into each child's total), so it stays a few rows. **Days** is rewritten on every save, so it stays small too.
  Only **Log** grows: about 30 rows a day for two children, around 11,000 a year. A Sheet holds 10 million cells
  (Google is raising that to 20 million), so the Log takes several decades to fill.
- **Daily limits:** a screen asks the Sheet for changes once a minute while it's on screen, and saves when
  something changes. That's well inside what a free Google account allows; the limit that matters is 30 requests
  at the same moment per account, far above a family's screens.
- **If the Log ever gets too big:** Star Garden doesn't read the Log, so you can delete its oldest rows, or move
  them to another Sheet, at any time. Leave the **State** tab alone.

### The Sheet serving the page itself

A second way, for screens that are signed in to your Google account: paste
[`apps-script/Index.html`](../apps-script/Index.html) as well (**+ → HTML**, named exactly `Index`), deploy with
*Who has access:* **Only myself**, and open the web app's address on each screen. No token is needed, but every
screen must be signed in to the same Google account, and it can't be installed or used offline.

## 3. Keep it all at home: a home server

The data stays in your house, it works when the internet is down, and nothing goes to Google. Open the server's
own address on every screen; it saves there by itself, with nothing to type.

### With Docker

On any always-on computer with Docker (a NAS, a mini PC, a Raspberry Pi, a Linux server):

```bash
git clone --depth 1 https://github.com/swapanshridhar/star-garden.git
cd star-garden
docker compose up -d --build
```

Open `http://<that computer's IP address>:8080` on the tablet. The set-up guide starts by itself.

- The data is a SQLite database in `./data`, next to `docker-compose.yml`, with `days.csv` and `log.csv`
  rewritten on every save. SQLite comes with Python inside the container; nothing else to install.
- **Port 8080 already in use** on that computer (another app has it)? Choose another before starting:
  `echo STAR_GARDEN_PORT=8090 > .env`, then open `http://<that computer's IP address>:8090`. The `.env` file
  isn't in git, so updates keep it.
- To update: `git pull`, then `docker compose up -d --build`. The data folder is kept. Screens open on it reload into
  the new version by themselves within a minute or two, once nobody's tapping. The Grown-up corner → About Star Garden
  → **Check for updates** says when a new version is out.
- Moving from another computer? Copy its `data` folder here first, then `sudo chown -R 10001:10001 data`.
- It needs about 30 MB of memory and almost no CPU.

### With Python (no Docker)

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

## If something doesn't work

| What you see | What to do |
|---|---|
| No **Install** button | iPad and iPhone: Share → Add to Home Screen, under View More on iOS 26 (Safari, Chrome and other browsers since iOS 16.4). Android: Chrome's ⋮ menu → Install app. A home server's `http://` address can't be installed: see [HTTPS at home](#https-at-home). |
| Set up by mistake, or want a clean slate after trying it | Grown-up corner → Saving and backup → **Start over on this screen** (download a backup first if you might want anything back). It erases that screen's children, jobs and stars, then the set-up guide starts again. On an iPad or iPhone, deleting the Home Screen icon also erases its copy; and something set up in the browser instead of from the icon is a separate copy, cleared from Settings → Apps → Safari → Advanced → Website Data. To just change a name, job or reward, use **Open the set-up guide** instead. |
| No **Star Garden** menu in the Sheet | Reload the Sheet and wait a few seconds. Still nothing? Check that `Code.gs` was saved in Extensions → Apps Script. |
| "That isn't the web app's address" after Connect a screen | Paste the address from Deploy → Manage deployments → Web app URL (it ends in `/exec`), not the Sheet's own address. No web app yet? Do step 4 first. |
| "Couldn't reach that address" | The deployment's *Who has access* must be **Anyone**. Then in the Sheet choose **Star Garden → Change the web app address** and paste the one ending in `/exec` from Deploy → Manage deployments, not the editor's address; it makes a new link. |
| "The token was refused" | The link came from another Sheet, or a different copy of the script. Choose Star Garden → Connect a screen in this Sheet and use its link. |
| A phone shows an empty Star Garden | It isn't connected yet. Scan the QR code from the tablet (Grown-up corner → Saving and backup), rather than opening the plain address. |
| The hosted page can't reach a home server | A page on `https://` isn't allowed to reach a plain `http://` address. Open the home server's own address on that screen instead. |
| Data gone after clearing the browser | On "just this screen", the data lives in the browser. Restore your last backup in Grown-up corner → Saving and backup, and consider a Sheet. |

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
- Installing it as an app: install the [copy anyone can open](https://swapanshridhar.github.io/star-garden/app/) (options 1 and 2). Browsers only
  offer **Install** for a secure (`https://`) address, so a plain `http://` home address gets **Add to Home
  screen**, a shortcut that opens in the browser. For a real app window there, see [HTTPS at home](#https-at-home).
- A touch monitor with a small computer works as well as a tablet: for example a 24-inch touch monitor on a wall
  arm with a Raspberry Pi 5 running Android or a Linux kiosk browser. Mount the middle of the screen at about the
  child's eye level (around 90–110 cm for ages 3 to 5).
- Landscape shows the day in columns; a phone in portrait shows one column.

## HTTPS at home

Only for a **home server** (option 3), and only to **install Star Garden as an app** there (its own window, no
address bar, its own icon). Browsers offer "Install" only for a secure `https://` address with a certificate they
trust. Everything else works on plain `http://`. Options 1 and 2 are already `https://`.

From easiest:

1. **Skip it.** On a plain `http://` address, use the browser's *Add to Home screen* for a shortcut, then turn on
   Grown-up corner → Screen and sound → **Full screen on this screen**. On a wall screen, that looks almost the
   same as an installed app.
2. **Use option 2 instead.** The copy anyone can open is already `https://` and installs as it is, with your data
   in a Google Sheet rather than at home.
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
