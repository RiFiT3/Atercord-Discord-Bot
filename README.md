# Apexion Discord

A Discord bot for an Aternos Minecraft server. Start it, stop it, restart it, and check who is online without keeping the Aternos panel open in another tab.


## read this first

This is unofficial automation. Aternos can rate-limit, suspend, or ban your account or server for using it. Use an account you can afford to lose.

No warranty. If your server gets nuked, your account gets banned, or your world disappears, that is on you. Do not come crying to the issue tracker — I cannot get your account back.

## Commands

| Command | What it does |
| --- | --- |
| `/configure` | Links a server with your `ATERNOS_SESSION` cookie |
| `/start` | Starts the linked server |
| `/stop` | Stops it |
| `/restart` | Restarts it |
| `/status` | Address, software, version, MOTD, and player count |
| `/players` | Who is online right now |
| `/unlink` | Removes the link and the stored cookie |
| `/help` | Setup notes inside Discord |

Run `/configure` again to switch servers. Replies are private, so the channel does not turn into bot spam.

## Setup

You need Node.js 20+, a Discord bot, and an Aternos account with a server.

1. Create an application at https://discord.com/developers/applications and add a bot.
2. Copy the token from **Bot → Reset Token**.
3. Invite it with the `bot` and `applications.commands` scopes.
4. Put the token in `INLINE_BOT_TOKEN` in `bot.js`, or set `DISCORD_TOKEN` in the environment.
5. Run:

```bash
npm install
npm start
```

6. In Discord, run `/configure` with your Aternos cookie.

Global commands can take a few minutes to show up the first time.

### Token

There is a big square near the top of `bot.js`. Paste the token into `INLINE_BOT_TOKEN`. If that box is left as the placeholder, `DISCORD_TOKEN`, `DISCORD_BOT_TOKEN`, or `BOT_TOKEN` is used instead.

Do not put a real token in a public copy, paste it in an issue, or send it to strangers.

### Aternos cookie

1. Log in at https://aternos.org.
2. Open https://aternos.org/servers/.
3. DevTools → **Application** → **Cookies** → `https://aternos.org`.
4. Copy `ATERNOS_SESSION`.
5. Run `/configure session:<value>`.

The cookie is basically a password. It stays in RAM and disappears with `/unlink` or a restart.

## Hosting

- **Memory only.** A restart wipes every link and session. Everyone runs `/configure` again. Annoying, but there is nothing to provision.
- **Cloudflare.** Aternos blocks a lot of datacenter IPs. The bot uses `wreq-js` for a real Chrome TLS/HTTP2 fingerprint, then `curl-impersonate-chrome` if installed, then normal `fetch`. If every transport gets challenged, use a VPS or another network. It will say the session could not be verified instead of lying.
- **Edition icons.** The bot uploads `apexion_java` and `apexion_bedrock` as application emojis on first start, so the grass and bedrock blocks render instead of flat squares. If Discord rejects the upload, it falls back to 🌿 and 🪨.
- **One instance per token.** Two copies will reconnect and fight over slash commands.
- **Health check.** `GET /health` on `$SERVER_PORT`, falling back to `$PORT` and then `3000`, for Render, Railway, Replit, Pella, and similar hosts. It also reports `memory.rssMb` and `memory.heapUsedMb`. Start command: `npm start`.
- **Low-memory mode.** The bot has no database and writes no data files. Runtime caches are deliberately bounded, Discord.js message/presence/reaction caches are disabled, and `npm start` uses `--max-semi-space-size=1 --optimize-for-size`. The app source is about 110 KB; the fixed Node.js + Discord.js runtime floor is roughly 65 MB idle RSS in local testing, and `discord.js` is the main install-size cost. `wreq-js` is loaded only when an Aternos request needs its browser TLS fingerprint.
- **Entry file.** `npm start` runs `index.js`, which hands off to `bot.js`. Running `node bot.js` directly still works, so a panel locked to either name is fine.

## Config

| Variable | Default | Purpose |
| --- | --- | --- |
| `DISCORD_TOKEN` | none | Fallback bot token when the square in `bot.js` is left as the placeholder. `DISCORD_BOT_TOKEN` and `BOT_TOKEN` also work. |
| `SERVER_PORT` | none | Health server port. Preferred because some panels route the public URL here. |
| `PORT` | `3000` | Fallback health server port when `SERVER_PORT` is not set. |
| `BOT_PRESENCE` | `Aternos servers • /configure` | Custom status. |
| `CURL_IMPERSONATE_BIN` | auto | Optional path to `curl-impersonate-chrome`. `wreq-js` is used first and needs no external binary. |

## When it breaks

- **Exits on startup** — missing or invalid token.
- **Commands missing** — wait a few minutes; check the `applications.commands` scope.
- **Session invalid** — copy a fresh `ATERNOS_SESSION`.
- **Status unknown** — that is not offline. Both checks failed; try again.
- **Bedrock player list empty** — Bedrock does not return names in the ping.
- **`/stop` or `/restart` rejected** — the bot fetches a fresh Aternos action token for every command now. If the server is still starting, wait for `/status` to say online and try again.

## Security

The bot token and Aternos cookie are credentials. Keep them out of screenshots and issue reports.

> **Private test copy:** a live bot token is currently filled into the square in `bot.js`. Do not share, fork, or make this repository public while that token is there. Before publishing, remove the token, replace it with `PASTE_YOUR_DISCORD_BOT_TOKEN_HERE`, and reset the token in the Discord Developer Portal.

## License

MIT. See `LICENSE`.

Not affiliated with Aternos, Mojang, or Discord.
