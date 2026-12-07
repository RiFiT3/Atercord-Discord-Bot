<div align="center">

<h1>Atercord</h1>

<p><strong>Atercord is a Discord bot that starts an Aternos server using commands.</strong><br>
It can also stop, restart, and check the server without keeping the Aternos panel open.</p>

<p>
  <a href="https://discord.com/oauth2/authorize?client_id=1564653920687489055&permissions=3221310464&scope=bot%20applications.commands"><img src="https://img.shields.io/badge/Add_to_Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Add Atercord to Discord"></a>
  <a href="https://discord.gg/ZQJWE6qv7k"><img src="https://img.shields.io/badge/Join_Support-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Join the Apexion Discord"></a>
  <a href="https://github.com/RiFiT3/Atercord-Discord-Bot/releases"><img src="https://img.shields.io/badge/Download-v1.0.0-2ea44f?style=for-the-badge&logo=github&logoColor=white" alt="Download Atercord"></a>
</p>

<p><sub>Release v1.0.0 &middot; Node.js 20+ &middot; MIT</sub></p>

</div>

---

> [!WARNING]
> Your Aternos account may be banned at any time. Use this software at your own risk. Read the [Terms of Service](#terms-of-service).

## Use the hosted bot

[Add Atercord to your Discord server](https://discord.com/oauth2/authorize?client_id=1564653920687489055&permissions=3221310464&scope=bot%20applications.commands)

After adding it, run `/configure` in your server.

> [!TIP]
> If you have any issues, join the [Apexion Discord server](https://discord.gg/ZQJWE6qv7k) and create a ticket.

## Read this first

This is unofficial automation. Aternos can rate-limit, suspend, or ban your account or server. Use an account you can afford to lose.

No warranty. If your server gets nuked, your account gets banned, or your world disappears, that's on you. I can't get your account back.

## Commands

| Command | What it does |
| --- | --- |
| `/configure` | Links a server with your `ATERNOS_SESSION` cookie |
| `/start` | Starts the linked server |
| `/stop` | Stops it; says it is already offline when stopped, or already stopping while it shuts down |
| `/restart` | Restarts it; starts it instead when it is offline, and says already restarting while it boots |
| `/status` | Address, software, version, MOTD, and player count |
| `/players` | Who is online right now |
| `/settings` | Admin panel for live chat, player heads, automatic status, and queue confirmation |
| `/unlink` | Removes the link and the stored cookie |
| `/help` | Setup notes inside Discord |

Replies are private. Run `/configure` again to switch servers.

`/status` and `/players` always fetch a fresh Aternos status, including starting, loading, preparing, queue (with position and estimated wait), saving, stopping, and restarting states. Internal background checks are cached for up to 45 seconds to avoid rate limits.

### Live chat and alerts

Run `/settings` as someone with **Manage Server**. The panel has four toggles:

- **Live chats** chooses a text channel for player chat from the Aternos console. Only lines in the form `<Player> message` are forwarded. Joins, leaves, commands, and server log output are ignored. The console reconnects automatically after the bot or server restarts and while the Aternos server is offline, so reselecting the channel is not needed. Every chat line is forwarded the moment Aternos sends it, with no batching delay; up to two messages are sent at once, so spam shows up right away too.
- **Player heads** turns the square inline head icon on or off next to player names in live chat, `/status`, and `/players`. A new player's face is uploaded before their first chat line is sent, so the message appears complete and is never edited afterwards; `/status` and `/players` also upload any missing faces before replying. The bot keeps only the newest 167 head emojis and automatically deletes the oldest, so the emoji slots and storage stay bounded. Set `HEAD_STORAGE_LIMIT` to change the cap.
- **Auto status** notifies the person who used `/start` or `/restart` when the server comes online. It removes that command's reply and sends the online update as an ephemeral message only they can see, including the Aternos offline countdown when available. If the interaction has expired, it falls back to a DM. It checks the console's online/ready signal immediately, so the notice is sent as soon as the server finishes starting instead of waiting for the next poll. An older online notice is removed when that person runs another command or when the server is started, restarted, or stopped again. Stopping a server does not send an auto status notice.
- **Queue confirm** accepts Aternos's **Confirm Now** queue prompt automatically. It is on by default and retries for a short time if Aternos rejects the first click. Turn it off to confirm manually.

Queue progress is always posted back to the `/start` or `/restart` reply as **🕓 Waiting in queue**, with the queue position and estimated wait. When the server reaches the front, the reply changes to the confirmation state. Queue watching does not require Auto status to be on.

Settings are stored in `atercord-settings.json`. Linked servers and their Aternos cookies are stored in `atercord-links.json`. Both files are restored automatically after the bot, computer, or container restarts when the disk is persistent. `atercord-links.json` is owner-only and contains session cookies: never commit it, upload it, or share it.

A small `atercord-chat-history.json` records one-way fingerprints of the last forwarded chat lines. It lets a restarted bot skip Aternos's replayed console backlog without posting deleted chat again. It never stores chat text or player cookies, and live repeated messages are not deduplicated.

## Setup

You need Node.js 20+, a Discord bot, and an Aternos account with a server.

1. Create an application at https://discord.com/developers/applications and add a bot.
2. Copy the token from **Bot > Reset Token**.
3. Invite it with the `bot` and `applications.commands` scopes.
4. Download the release archive for your OS and CPU from [Releases](#releases) and extract it.
5. Double-click the start file for your system (`Start Atercord.bat`, `Start Atercord.command`, or `Start Atercord.sh`).
6. Paste your token when asked, then run `/configure` in Discord with your Aternos cookie.

Slash commands can take a few minutes to appear the first time.

## Releases

Download the archive for your system from [Releases](https://github.com/RiFiT3/Atercord-Discord-Bot/releases):

- **Windows x64:** `Atercord-v1.0.0-windows-amd64.zip`
- **Windows ARM64:** `Atercord-v1.0.0-windows-arm64.zip`
- **macOS Intel:** `Atercord-v1.0.0-darwin-amd64.tar.gz`
- **macOS Apple Silicon:** `Atercord-v1.0.0-darwin-arm64.tar.gz`
- **Linux x64:** `Atercord-v1.0.0-linux-amd64.tar.gz`
- **Linux ARM64:** `Atercord-v1.0.0-linux-arm64.tar.gz`

Extract the archive. It contains `Start Atercord.bat`, `Start Atercord.command`, and `Start Atercord.sh`; double-click the one for your system. It asks for your Discord bot token, installs dependencies, and starts the bot. The invite link appears in the terminal. Node.js 20+ is still required.

These are 64-bit packages. If macOS blocks the start file, right-click it and choose Open.

## Token

The start files ask for the token and set `BOT_TOKEN` for that terminal. If you run the bot manually, set `BOT_TOKEN` or paste the token anywhere inside the box at the top of `bot.js`. Keep it inside the box only. Labels, quotes, and spaces don't matter.

For hosting panels, add `BOT_TOKEN=your-token-here` as an environment variable. `DISCORD_TOKEN` and `DISCORD_BOT_TOKEN` also work. You can also put it in `.env`, `token.txt`, `token`, or `bot-token.txt`.

This copy does not include a token. Keep the repo private. If it goes public or is shared, reset the token in the Discord Developer Portal. Removing it from the latest commit won't erase git history, so previous commits may still contain an old token.

## Aternos cookie

1. Log in at https://aternos.org.
2. Open https://aternos.org/servers/.
3. Open DevTools > Application > Cookies > `https://aternos.org`.
4. Copy `ATERNOS_SESSION`.
5. Run `/configure session:<value>`.

The cookie is a password. `/configure` saves it to the owner-only `atercord-links.json` so the link survives restarts, and `/unlink` removes it. Never share that file.

## Hosting

You can run Atercord on your own computer or on a host. It's a single Node.js process and it doesn't use a database. Links and Aternos cookies are saved in `atercord-links.json`, and server settings in `atercord-settings.json`; both are restored after a restart when the disk is persistent.

### Run it on your own PC

Works on Windows, macOS, and Linux.

1. Install Node.js 20 or newer from https://nodejs.org. The installer comes with npm.
2. Download the release archive for your OS and CPU and extract it.
3. Double-click the start file for your system.
4. Paste your token when asked.
5. After it connects, the console prints an invite link. Open it and invite the bot with the `bot` and `applications.commands` scopes.
6. Run `/configure` in Discord with your `ATERNOS_SESSION` cookie.

If macOS blocks the start file, right-click it and choose Open.

Keep the terminal open while the bot is running. Closing it stops the bot.

### Run it on a free host

Free plans change all the time, and some hosts block Aternos. If `/configure` says the session can't be verified, that host's IP is probably blocked. Try another host or a VPS.

Some free hosts to try:

- [Pella](https://www.pella.app/free-discord-bot-hosting)
- [KataBump](https://katabump.com/en/discord-bot-hosting)
- [Bot-Hosting.net](https://bot-hosting.net/discord-bot-hosting)
- [Wispbyte](https://wispbyte.com/)
- [SillyDev](https://sillydev.co.uk/discord-bot-hosting)
- [Daki](https://daki.cc/products/free-bot-hosting)
- [FPS.ms](https://fps.ms/free-discord-bot-hosting)
- [Lunafy](https://lunafy.run/en/discord-bot-hosting)
- [Discloud](https://discloud.com/)
- [Railway](https://railway.com/)
- [Oracle Cloud Always Free](https://www.oracle.com/cloud/free/)

Free host setup:

1. Upload the package or connect the GitHub repo.
2. Pick Node.js 20 or newer. Use `npm start` as the start command (or `node index.js`). If the host asks for an install command, use `npm install`.
3. Put `BOT_TOKEN` in the host's environment variables or secrets. Don't paste the token into `bot.js`.
4. If the host requires an open port or health check, set `PORT` and use `/health`. Many bot hosts don't need a port.
5. Start it and copy the invite link from the logs.
6. Run `/configure` in Discord.

The repo already has the files most panels look for:

- `npm start`, `node index.js`, `node server.js`, and `node bot.js` all work.
- `Dockerfile`, `docker-compose.yml`, `Procfile`, `render.yaml`, `railway.json`, `fly.toml`, `app.json`, `nixpacks.toml`, `discloud.config`, `.replit`, and `ecosystem.config.cjs` are included.
- `start.sh` and `start.bat` are there for panels that ask for a start file.

If a panel asks for a start command, use `npm start`. If it asks for a main file, use `index.js`.

A few things that apply everywhere:

- Use 256 MB RAM or more if you can. 100–128 MB may work because the start script uses low-memory Node flags, but it's close.
- Run one copy per token. Two copies will fight over slash commands.
- Free hosts restart containers. On a host with persistent storage, `/settings` choices and linked servers are restored from `atercord-settings.json` and `atercord-links.json`. On temporary storage, both files are wiped and everyone runs `/configure` again.
- A small VPS is more reliable than free panels if you want the bot online all the time.
- Only give a host your bot token. Never give it your Discord password or Aternos password. The Aternos cookie goes in `/configure`, not in the hosting panel.

The health server listens on `SERVER_PORT`, then `PORT`, then `3000`. Under heavy load, extra commands get a "bot busy" reply instead of crashing.

## Config

Optional: `BOT_TOKEN`, `DISCORD_TOKEN`, `DISCORD_BOT_TOKEN`, `SERVER_PORT`, `PORT`, `BOT_PRESENCE`, `SETTINGS_FILE`, `LINKS_FILE`, `CHAT_HISTORY_FILE`, and `CURL_IMPERSONATE_BIN`. `SETTINGS_FILE` defaults to `atercord-settings.json`, `LINKS_FILE` to `atercord-links.json`, and `CHAT_HISTORY_FILE` to `atercord-chat-history.json`, all in the working directory.

Traffic limits: `ATERNOS_CONCURRENCY`, `ATERNOS_QUEUE_LIMIT`, `ATERNOS_QUEUE_TIMEOUT_MS`, and `MAX_ACTIVE_INTERACTIONS`.

Console limits: `CONSOLE_MAX_STREAMS` caps simultaneous Aternos console sockets (default 50). `INSTANCE_LOCK_FILE` moves the single-instance lock (default `atercord-instance.lock` in the working directory). `ALLOW_MULTIPLE_INSTANCES=1` disables the lock for hosts that intentionally run several replicas with separate gateways.

## If something breaks

- **Bot exits on startup:** token missing or invalid.
- **Commands missing:** wait a few minutes and check the `applications.commands` scope.
- **Session invalid:** use a fresh `ATERNOS_SESSION`.
- **Status unknown:** that doesn't mean offline. Both checks failed; try again.
- **Bedrock player list empty:** normal. Bedrock doesn't return names.
- **Stop or restart rejected:** wait until `/status` says online and try again.
- **Live chat is empty:** open `/settings`, choose a live chats channel, and make sure the Aternos session is still valid. The console log should say `connecting with browser TLS`. A `handshake rejected` error means the session expired or the host is blocked; live chat pauses for 30 minutes and re-linking clears the pause. Run `/configure` again with a fresh session.
- **Repeated `gateway session resumed` or `socket error` lines:** usually a second copy of the bot using the same token, or a host that restarts overlapping containers. Run one copy per token. On a shared disk the bot now stops a second copy with `another Atercord instance ... is already running`; set `ALLOW_MULTIPLE_INSTANCES=1` only when the copies are intentional. Reconnects back off and only log one line per minute.

## Security

Token and cookie are passwords. Don't post them. Linked servers and their Aternos session cookies are written to `atercord-links.json` (mode `0600`, and `./data` in Docker Compose). Keep that file private and never commit or upload it. The settings file contains only channel IDs and on/off switches.

## Terms of Service

By using Atercord, you agree to these terms.

1. **Aternos doesn't allow this.** Atercord automates the Aternos website, which breaks [their terms](https://aternos.gmbh/en/aternos/terms). I'm not responsible if your account or server gets suspended or banned. Use an account you can afford to lose.
2. **No promises.** The bot or this repository can stop working, change, or be taken down at any time. There is no uptime guarantee.
3. **Your cookie is your responsibility.** `/configure` stores your `ATERNOS_SESSION` cookie in `atercord-links.json` so the link can be restored after a restart. It is owner-only and `/unlink` removes it. If you use someone else's copy of the bot, you're trusting that person with the cookie. If you don't trust them, [run your own](#hosting). The settings file contains only channel IDs and on/off switches, never cookies or tokens.
4. **No warranty.** The bot comes as-is. I can't recover a banned account, a deleted server, or a lost world.
5. **These terms can change.** If the bot changes, these terms may change too. Continuing to use it means you accept the new version.

Atercord uses your Discord user ID to keep track of your linked server and your Aternos session to send requests to Aternos. It doesn't need your Aternos password. Don't paste your password anywhere.

If something here is unclear, open an issue on the [GitHub repository](https://github.com/RiFiT3/Atercord-Discord-Bot/issues).

## Credits

Atercord wouldn't exist without [Sleeyax's Aternos Discord Bot](https://github.com/sleeyax/aternos-discord-bot). It's the project that got me into this, and I learned a lot from using it and reading through it. Credit for the inspiration goes to him.

## License

MIT. See `LICENSE`.

Not affiliated with Aternos, Mojang, or Discord.
