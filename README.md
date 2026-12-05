# Atercord

Atercord is a Discord bot for an Aternos server. Start, stop, restart, and check the server without keeping the Aternos panel open.

> [!WARNING]
> Your Aternos account may be banned at any time. Use this software at your own risk. Read the [Terms of Service](#terms-of-service).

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
4. Put the token in `bot.js` (see below), or set `BOT_TOKEN`.
5. Run `npm install` and then `npm start`.
6. Run `/configure` in Discord with your Aternos cookie.

Slash commands can take a few minutes to appear the first time.

## Releases

Packaged source is on the [Releases](https://github.com/RiFiT3/Atercord-Discord-Bot/releases) page. Download the `.zip` or `.tar.gz`, run `npm install`, add your token, then `npm start`. These are source packages, not standalone executables, so Node.js 20+ is still required. Use the `.md5` file if you want to check the download.

## Token

Paste the token on one of the empty lines inside the box at the top of `bot.js`. Keep it inside the box only. Labels, quotes, and spaces don't matter.

For hosting panels, add `BOT_TOKEN=your-token-here` as an environment variable. `DISCORD_TOKEN` and `DISCORD_BOT_TOKEN` also work. You can also put it in `.env`, `token.txt`, `token`, or `bot-token.txt`.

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

Under heavy load, extra commands get a "bot busy" reply instead of crashing.

## Config

Optional: `BOT_TOKEN`, `DISCORD_TOKEN`, `DISCORD_BOT_TOKEN`, `SERVER_PORT`, `PORT`, `BOT_PRESENCE`, and `CURL_IMPERSONATE_BIN`.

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

## Terms of Service

By using Atercord, you agree to these terms.

1. **Aternos doesn't allow this.** Atercord automates the Aternos website, which breaks [their terms](https://aternos.gmbh/en/aternos/terms). I'm not responsible if your account or server gets suspended or banned. Use an account you can afford to lose.
2. **No promises.** The bot or this repository can stop working, change, or be taken down at any time. There is no uptime guarantee.
3. **Your cookie is your responsibility.** `/configure` keeps your `ATERNOS_SESSION` cookie in memory so the bot can log in to Aternos. A restart or `/unlink` clears it. If you use someone else's copy of the bot, you're trusting that person with the cookie. If you don't trust them, [run your own](#hosting).
4. **No warranty.** The bot comes as-is. I can't recover a banned account, a deleted server, or a lost world.
5. **These terms can change.** If the bot changes, these terms may change too. Continuing to use it means you accept the new version.

Atercord uses your Discord user ID to keep track of your linked server and your Aternos session to send requests to Aternos. It doesn't need your Aternos password. Don't paste your password anywhere.

If something here is unclear, open an issue on the [GitHub repository](https://github.com/RiFiT3/Atercord-Discord-Bot/issues).

## Credits

Atercord wouldn't exist without [Sleeyax's Aternos Discord Bot](https://github.com/sleeyax/aternos-discord-bot). It's the project that got me into this, and I learned a lot from using it and reading through it. Credit for the inspiration goes to him.

Thanks to everyone who tested Atercord and told me what broke.

## License

MIT. See `LICENSE`.

Not affiliated with Aternos, Mojang, or Discord.
