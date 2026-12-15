<div align="center">

<h1>Atercord</h1>

<p><strong>Atercord is a Discord bot that starts an Aternos server using commands.</strong><br>
It can also stop, restart, and check the server without keeping the Aternos panel open.</p>

<p>
  <a href="https://discord.com/oauth2/authorize?client_id=1564653920687489055&permissions=3221310592&scope=bot%20applications.commands"><img src="https://img.shields.io/badge/Add_to_Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Add Atercord to Discord"></a>
  <a href="https://discord.gg/ZQJWE6qv7k"><img src="https://img.shields.io/badge/Join_Support-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Join the Apexion Discord"></a>
  <a href="https://github.com/RiFiT3/Atercord-Discord-Bot/releases"><img src="https://img.shields.io/badge/Download-v1.0.0-2ea44f?style=for-the-badge&logo=github&logoColor=white" alt="Download Atercord"></a>
</p>

<p><sub>Release v1.0.0 &middot; Node.js 20+ &middot; MIT</sub></p>

</div>

---

> [!WARNING]
> Your Aternos account may be banned at any time. Use this software at your own risk. Read the [Terms of Service](#terms-of-service).

## Use the hosted bot

[Add Atercord to your Discord server](https://discord.com/oauth2/authorize?client_id=1564653920687489055&permissions=3221310592&scope=bot%20applications.commands)

When you add it, the bot DMs you a 3-character setup code. Run `/configure session:<cookie> code:<code>` in your server — or put just `code` into `/settings` or `/switch` on first use. That server is then shared with everyone in the Discord server. Only the person who added the bot can change the server or its settings. If you already saved a session in DMs or another server, the bot uses it for the new server automatically without a new code.

> [!TIP]
> If you have any issues, join the [Apexion Discord server](https://discord.gg/ZQJWE6qv7k) and create a ticket.

## Read this first

This is unofficial automation. Aternos can rate-limit, suspend, or ban your account or server. Use an account you can afford to lose.

No warranty. If your server gets nuked, your account gets banned, or your world disappears, that's on you. I can't get your account back.

## Commands

| Command | Who | What it does |
| --- | --- | --- |
| `/configure` | Bot adder | Sets up the Discord server with your `ATERNOS_SESSION` cookie. Add `code` until setup is verified. |
| `/switch [code]` | Bot adder | Lists the other servers on the same Aternos account and switches the Discord server to one of them. `code` until setup is verified |
| `/start` | Everyone | Starts the shared server |
| `/stop` | Everyone | Stops it; says it is already offline when stopped, or already stopping while it shuts down |
| `/restart` | Everyone | Restarts it; starts it instead when it is offline, and says already restarting while it boots |
| `/status` | Everyone | Address, software, version, MOTD, and player count |
| `/players` | Everyone | Who is online right now |
| `/settings [code]` | Bot adder | Settings for live chat, player heads, automatic status, and queue confirmation. `code` until setup is verified |
| `/unlink` | Bot adder / anyone in DMs | Removes the shared server and its stored cookie, or your personal DM link |
| `/help` | Everyone | Short command guide with GitHub and issue-report links |

Replies are private, and the bot removes your previous reply in that channel/DM before sending the next one. In a Discord server, the person who added the bot sets up one shared Aternos server, and everyone there uses it. Use `/switch` or `/configure` (bot adder only) to change it. Links in other Discord servers are separate.

In DMs there is no code and no owner restriction: anyone can link and use their own server with `/configure`, `/start`, `/stop`, `/restart`, `/status`, `/players`, `/switch`, and `/unlink`. When the bot adder configures a Discord server, that session is also saved in their DMs so they can run every command by DMing the bot directly.

`/status` and `/players` always ask Aternos for a fresh status. Background checks are cached for up to 45 seconds so we don't hit rate limits.

Only the person who added the bot can use `/settings`. Live chat, auto status, and queue confirm are off by default. Player heads, achievements, deaths, and joins/leaves are on by default.

When the bot joins a Discord server, it looks up who added it from the server's audit log (or falls back to the server owner). If that person already saved a session in DMs or another server they set up, the bot uses it for the new server right away. Otherwise it creates a 3-character uppercase letter-and-digit setup code and DMs it only to them. If the code is left off `/configure`, `/settings`, or `/switch` before setup is verified, the bot privately shows the code to that person and asks for it. The invite link includes **View Audit Log** for this. After 5 wrong codes, setup is locked for 5 minutes. If the code is lost, remove the bot and add it again. Nothing about the code is posted publicly.

Live chat has three alert toggles: **Achievements** (green/purple embed), **Deaths** (red embed), and **Joins/Leaves** (yellow embed). All use the player head when **Player heads** is on.

Bedrock servers do not send normal player chat, so live chat messages are skipped for them, and `/settings` hides the Live chats control when every linked server in the guild is Bedrock. With player heads on, every Bedrock player uses the Steve head; with heads off, names are prefixed with `•`.

Settings and setup claims are stored in `atercord-settings.json`. Linked servers and cookies are stored in `atercord-links.json`. Both survive restarts if the disk is persistent. `atercord-links.json` contains session cookies — never commit it, upload it, or share it. `atercord-chat-history.json` only stores fingerprints, so it is safe to delete.

## Setup

You need Node.js 20+, a Discord bot, and an Aternos account with a server.

1. Create an application at https://discord.com/developers/applications and add a bot.
2. Copy the token from **Bot > Reset Token**.
3. Invite it with the `bot` and `applications.commands` scopes.
4. Download the release archive for your OS and CPU from [Releases](#releases) and extract it.
5. Double-click the start file for your system (`Start Atercord.bat`, `Start Atercord.command`, or `Start Atercord.sh`).
6. Paste your token when asked, then finish setup in Discord with the setup code and your Aternos cookie.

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
5. Paste it into `/configure session:<value> code:<code>` as the bot adder (or `/configure session:<value>` after setup).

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
6. Finish setup in Discord by running `/configure session:<cookie> code:<code>` with the setup code the bot DMs you.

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
2. Pick Node.js 20 or newer. Use `npm start` as the start command (or `node bot.js`). If the host asks for an install command, use `npm install`.
3. Put `BOT_TOKEN` in the host's environment variables or secrets. Don't paste the token into `bot.js`.
4. If the host requires an open port or health check, set `PORT` and use `/health`. Many bot hosts don't need a port.
5. Start it and copy the invite link from the logs.
6. Finish setup in Discord with `/configure session:<cookie> code:<code>` using the setup code the bot DMs you.

The repo already has the files most panels look for:

- `npm start` and `node bot.js` both work.
- `Dockerfile`, `docker-compose.yml`, `Procfile`, `render.yaml`, `railway.json`, `fly.toml`, `app.json`, `nixpacks.toml`, `discloud.config`, `.replit`, and `ecosystem.config.cjs` are included.
- `start.sh` and `start.bat` are there for panels that ask for a start file.

If a panel asks for a start command, use `npm start`. If it asks for a main file, use `bot.js`.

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

Token and cookie are passwords. Don't post them. Linked servers and their Aternos session cookies are written to `atercord-links.json` (mode `0600`, and `./data` in Docker Compose). Keep that file private and never commit or upload it. The settings file also stores setup claims (owner IDs, setup codes, and linked server IDs) but never cookies or tokens.

## Terms of Service

By using Atercord, you agree to these terms.

1. **Aternos doesn't allow this.** Atercord automates the Aternos website, which breaks [their terms](https://aternos.gmbh/en/aternos/terms). I'm not responsible if your account or server gets suspended or banned. Use an account you can afford to lose.
2. **No promises.** The bot or this repository can stop working, change, or be taken down at any time. There is no uptime guarantee.
3. **Your cookie is your responsibility.** `/configure` stores your `ATERNOS_SESSION` cookie in `atercord-links.json` so the link can be restored after a restart. It is owner-only and `/unlink` removes it. If you use someone else's copy of the bot, you're trusting that person with the cookie. If you don't trust them, [run your own](#hosting). The settings file also stores setup claims (owner IDs, setup codes, and linked server IDs), never cookies or tokens.
4. **No warranty.** The bot comes as-is. I can't recover a banned account, a deleted server, or a lost world.
5. **These terms can change.** If the bot changes, these terms may change too. Continuing to use it means you accept the new version.

Atercord uses your Discord user ID to keep track of your linked server and your Aternos session to send requests to Aternos. It doesn't need your Aternos password. Don't paste your password anywhere.

If something here is unclear, open an issue on the [GitHub repository](https://github.com/RiFiT3/Atercord-Discord-Bot/issues).

## Credits

Atercord wouldn't exist without [Sleeyax's Aternos Discord Bot](https://github.com/sleeyax/aternos-discord-bot). It's the project that got me into this, and I learned a lot from using it and reading through it. Credit for the inspiration goes to him.

## License

MIT. See `LICENSE`.

Not affiliated with Aternos, Mojang, or Discord.
