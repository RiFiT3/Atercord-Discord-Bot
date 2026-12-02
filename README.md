# Apexion Discord

A Discord bot for running an Aternos Minecraft server without opening the Aternos panel every time.

This is the public build: one bot file, one dependency, in-memory state, and no web dashboard. There is no database to provision and no build step.

## Commands

| Command | What it does |
| --- | --- |
| `/configure` | Links an Aternos server using your `ATERNOS_SESSION` cookie |
| `/start` | Starts the linked server |
| `/stop` | Stops the linked server |
| `/restart` | Restarts the linked server |
| `/status` | Shows address, software, version, MOTD, and player count |
| `/players` | Lists the players currently online |
| `/unlink` | Removes the link and the stored cookie |
| `/help` | Prints the short setup guide in Discord |

Replies are ephemeral, so the channel does not fill up with bot messages. If an Aternos account has more than one server, `/configure` shows a select menu. Running `/configure` again replaces the existing link instead of creating a second one.

## Requirements

- Node.js 20 or newer
- A Discord application with a bot token
- An Aternos account with at least one server
- Optional: `curl-impersonate-chrome` if your host gets challenged by Cloudflare

## Setup

1. Create an application at https://discord.com/developers/applications and add a bot.
2. Copy the bot token from **Bot → Reset Token**.
3. Invite the bot with the `bot` and `applications.commands` scopes. The OAuth2 URL generator in the developer portal will build the link for you.
4. Put the token in `bot.js` or set `DISCORD_TOKEN` in the environment.
5. Install and start:

```bash
npm install
npm start
```

6. In Discord, run `/configure` with your Aternos cookie.

Global slash commands can take a few minutes to appear the first time. The bot registers them on startup.

### Bot token

There is a marked block near the top of `bot.js`:

```js
const TOKEN_PLACEHOLDER = 'PASTE_YOUR_DISCORD_BOT_TOKEN_HERE';
const BOT_TOKEN = (process.env.DISCORD_TOKEN || '').trim() || TOKEN_PLACEHOLDER;
```

Paste the token between the quotes, or leave the placeholder alone and set `DISCORD_TOKEN`. The environment variable wins when both are present. Do not commit a real token.

### Getting the Aternos cookie

1. Sign in at https://aternos.org.
2. Open https://aternos.org/servers/.
3. Open DevTools → **Application** → **Cookies** → `https://aternos.org`.
4. Copy the value of `ATERNOS_SESSION`.
5. Run `/configure session:<paste the value>`.

The cookie is as sensitive as your password. It stays in memory and is removed by `/unlink` or a restart.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `DISCORD_TOKEN` | none | Bot token. Overrides the value in `bot.js`. |
| `PORT` | `3000` | Port for the health server. Most hosts set this for you. |
| `BOT_PRESENCE` | `Aternos servers • /configure` | Custom status text. |
| `CURL_IMPERSONATE_BIN` | auto-detected | Path to `curl-impersonate-chrome`. |

The bot exposes `GET /health` on `0.0.0.0:$PORT`. That is enough for Render, Railway, Replit, and similar Node hosts to see the process as alive. If the platform asks for a start command, use `npm start`.

## Hosting notes

**State is memory-only.** Links and Aternos sessions are wiped on every restart or redeploy. Users run `/configure` again afterwards. This is intentional; there is no database, volume, or external store.

**Aternos is not a normal API.** The bot reads the same pages the Aternos website uses. If Aternos changes its markup, a selector will need updating. That is the cost of not having an official API.

**Datacenter IPs get blocked.** Aternos puts Cloudflare in front of the panel. The bot tries `curl-impersonate-chrome` first and falls back to Node `fetch`. If both get a challenge page, run it on a VPS or a network that Aternos accepts. The bot will say the session could not be verified instead of pretending it worked.

**One instance per token.** Running two copies with the same bot token will make both reconnect and fight over slash command registration.

## Why one file?

Most free Node hosts are happier with a single process and a single entry point. Keeping the runtime in one file means no bundler, no workspace config, and no import path to fix when the host restarts. It is not a style statement; it is one less thing to break at 2am.

The only runtime dependency is `discord.js`. No transpiler or bundler sits between the source and the process.

## Troubleshooting

- **The bot exits immediately.** The token is missing or invalid. Check the startup log; the bot refuses to run with the placeholder still in place.
- **Slash commands are missing.** Wait a few minutes, then restart. Make sure the bot was invited with the `applications.commands` scope.
- **Aternos says the session is invalid.** Copy `ATERNOS_SESSION` again. Cookies expire, and signing out of Aternos invalidates them.
- **Status says unknown.** Both the Aternos page and the Minecraft ping failed. That is not the same as offline, so the bot avoids calling it offline.
- **`/players` is empty on Bedrock.** Bedrock does not return player names in the ping response used here.

## Security

The bot token and the Aternos session cookie are credentials. Keep them out of git, screenshots, and issue reports. The public files contain placeholders only.

## License

MIT. See `LICENSE`.

Not affiliated with Aternos, Mojang, or Discord.
