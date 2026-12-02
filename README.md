# Apexion Discord

A Discord bot for an Aternos Minecraft server. Start it, stop it, restart it, and check who is online without keeping the Aternos panel open in another tab.

One Node process. One dependency. State lives in memory.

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
4. Put the token in `bot.js`, or set `DISCORD_TOKEN` in the environment.
5. Run:

```bash
npm install
npm start
```

6. In Discord, run `/configure` with your Aternos cookie.

Global commands can take a few minutes to show up the first time.

### Token

There is a marked block near the top of `bot.js`. Paste the token there, or leave the placeholder and set `DISCORD_TOKEN`. The environment variable wins.

Do not commit the token, paste it in an issue, or send it to strangers.

### Aternos cookie

1. Log in at https://aternos.org.
2. Open https://aternos.org/servers/.
3. DevTools → **Application** → **Cookies** → `https://aternos.org`.
4. Copy `ATERNOS_SESSION`.
5. Run `/configure session:<value>`.

The cookie is basically a password. It stays in RAM and disappears with `/unlink` or a restart.

## Hosting

- **Memory only.** A restart wipes every link and session. Everyone runs `/configure` again. Annoying, but there is nothing to provision.
- **Cloudflare.** Aternos blocks a lot of datacenter IPs. The bot tries `curl-impersonate-chrome`, then normal `fetch`. If both get challenged, use a VPS or another network. It will say the session could not be verified instead of lying.
- **One instance per token.** Two copies will reconnect and fight over slash commands.
- **Health check.** `GET /health` on `$PORT`, for Render, Railway, Replit, and similar hosts. Start command: `npm start`.

## Config

| Variable | Default | Purpose |
| --- | --- | --- |
| `DISCORD_TOKEN` | none | Bot token. Overrides the value in `bot.js`. |
| `PORT` | `3000` | Health server port. Most hosts set this. |
| `BOT_PRESENCE` | `Aternos servers • /configure` | Custom status. |
| `CURL_IMPERSONATE_BIN` | auto | Path to `curl-impersonate-chrome`. |

## When it breaks

- **Exits on startup** — missing or invalid token.
- **Commands missing** — wait a few minutes; check the `applications.commands` scope.
- **Session invalid** — copy a fresh `ATERNOS_SESSION`.
- **Status unknown** — that is not offline. Both checks failed; try again.
- **Bedrock player list empty** — Bedrock does not return names in the ping.

## Security

The bot token and Aternos cookie are credentials. Keep them out of git, screenshots, and issue reports. The files in this repo contain placeholders only.

## License

MIT. See `LICENSE`.

Not affiliated with Aternos, Mojang, or Discord.
