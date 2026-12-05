# Atercord

Atercord is a Discord bot for an Aternos server. Start, stop, restart, and check the server without keeping the Aternos panel open.

## Read this first

This is unofficial automation. Aternos can rate-limit, suspend, or ban your account or server. Use an account you can afford to lose.

No warranty. If your server gets nuked, your account gets banned, or your world disappears, that's on you. I can't get your account back.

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

Replies are private. Run `/configure` again to switch servers.

`/status` and `/players` reuse the last check for up to 45 seconds so they reply fast. `/start`, `/stop`, and `/restart` clear that cache.

## Setup

You need Node.js 20+, a Discord bot, and an Aternos account with a server.

1. Create an application at https://discord.com/developers/applications and add a bot.
2. Copy the token from **Bot > Reset Token**.
3. Invite it with the `bot` and `applications.commands` scopes.
4. Put the token in `bot.js` (see below), or set `DISCORD_TOKEN`.
5. Run `npm install` and then `npm start`.
6. Run `/configure` in Discord with your Aternos cookie.

Slash commands can take a few minutes to appear the first time.

## Token

Paste the token on one of the empty lines inside the box at the top of `bot.js`. Keep it inside the box only. Labels, quotes, and spaces don't matter.

You can also put it in `.env`, `token.txt`, `token`, or `bot-token.txt`, or set `DISCORD_TOKEN`, `DISCORD_BOT_TOKEN`, or `BOT_TOKEN` in the host panel.

This copy does not include a token. Keep the repo private. If it goes public or is shared, reset the token in the Discord Developer Portal. Removing it from the latest commit won't erase git history, so previous commits may still contain an old token.

## Aternos cookie

1. Log in at https://aternos.org.
2. Open https://aternos.org/servers/.
3. Open DevTools > Application > Cookies > `https://aternos.org`.
4. Copy `ATERNOS_SESSION`.
5. Run `/configure session:<value>`.

The cookie is a password. It stays in RAM and is cleared by `/unlink` or a restart.

## Hosting

No database. A restart clears links and cookies, so everyone runs `/configure` again.

Aternos blocks some hosts. If the session can't be verified, try a VPS or another network.

Run one instance per token. Two copies will fight over slash commands.

Health check: `GET /health` on `SERVER_PORT`, then `PORT`, then `3000`. It shows memory and queue counts.

Start with `npm start` or `node bot.js`.

Logs are coloured in a normal terminal. If your hosting panel keeps ANSI colours, set `FORCE_COLOR=1`.

Under heavy load, extra commands get a "bot busy" reply instead of crashing.

## Config

Optional: `DISCORD_TOKEN`, `SERVER_PORT`, `PORT`, `BOT_PRESENCE`, and `CURL_IMPERSONATE_BIN`.

Traffic limits: `ATERNOS_CONCURRENCY`, `ATERNOS_QUEUE_LIMIT`, `ATERNOS_QUEUE_TIMEOUT_MS`, `MAX_ACTIVE_INTERACTIONS`, and `HEAD_QUEUE_LIMIT`.

## If something breaks

- **Bot exits on startup:** token missing or invalid.
- **Commands missing:** wait a few minutes and check the `applications.commands` scope.
- **Session invalid:** use a fresh `ATERNOS_SESSION`.
- **Status unknown:** that doesn't mean offline. Both checks failed; try again.
- **Bedrock player list empty:** normal. Bedrock doesn't return names.
- **Stop or restart rejected:** wait until `/status` says online and try again.

## Security

Token and cookie are passwords. Don't post them.

## License

MIT. See `LICENSE`.

Not affiliated with Aternos, Mojang, or Discord.
