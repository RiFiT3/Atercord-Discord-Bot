<div align="center">
  <img src="assets/icon.png" alt="Atercord logo" width="116" height="116">

  <h1>Atercord</h1>

  <p><strong>Start, stop, and check your Aternos server from Discord.</strong><br>
  One shared server per Discord server, plus private controls in DMs.</p>

  <p>
    <a href="https://discord.com/oauth2/authorize?client_id=1564653920687489055&permissions=3221310592&scope=bot%20applications.commands"><img src="https://img.shields.io/badge/Add_to_Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Add Atercord to Discord"></a>
    <a href="https://discord.gg/ZQJWE6qv7k"><img src="https://img.shields.io/badge/Support-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Join the support server"></a>
    <a href="https://github.com/RiFiT3/Atercord-Discord-Bot/issues"><img src="https://img.shields.io/badge/Report_an_issue-24292f?style=for-the-badge&logo=github&logoColor=white" alt="Report an issue"></a>
  </p>

  <sub>Hosted bot &middot; Java &amp; Bedrock &middot; Self-host with Node.js 20+ &middot; MIT</sub>
</div>

> [!WARNING]
> Aternos doesn't officially support automation. Using Atercord can get your Aternos account limited or banned. Use it at your own risk.

## Add Atercord

1. Invite the hosted bot using **Add to Discord** above and keep the permissions it asks for.
2. When it joins, the bot DMs the person who added it a 3-character setup code.
3. Copy your Aternos cookie (steps below), then run `/configure session:<cookie> code:<code>` in that Discord server.
4. Run `/start`. That server is now shared with everyone in the Discord server.

Only the person who added the bot can run `/configure`, `/switch`, `/settings`, and `/unlink` there. Everyone else can run `/start`, `/stop`, `/restart`, `/status`, `/players`, and `/help` on the same server.

### Get your Aternos cookie

1. Log in at [aternos.org](https://aternos.org) and open [aternos.org/servers](https://aternos.org/servers/).
2. Open DevTools (`F12`) → **Application** → **Cookies** → `https://aternos.org`.
3. Copy the `ATERNOS_SESSION` value.
4. Paste it into `/configure session:<value> ...`.

Pasting the whole cookie header works too; Atercord keeps only `ATERNOS_SESSION`. It never asks for your Aternos password. Treat the cookie like a password.

## Commands

| Command | What it does |
| --- | --- |
| `/configure session:<cookie> [code]` | Connect the Aternos account used by this Discord server. |
| `/start` · `/stop` · `/restart` | Control the shared server. |
| `/status` · `/players` | Live status, players, and the server address/port as separate copyable blocks. |
| `/switch [code]` | Pick another server from the same Aternos account. |
| `/settings [code]` | Live chat channel, player heads, achievements, deaths, joins, auto status, and queue confirm. |
| `/unlink` | Remove the shared server and its saved cookie (owner), or your own DM link. |
| `/help` | Short command guide and GitHub links. |

In DMs, anyone can use `/configure`, `/start`, `/stop`, `/restart`, `/status`, `/players`, `/switch`, `/unlink`, and `/help` on their own linked server. There is no setup code and no owner lock in DMs.

### Good to know

- **Defaults:** live chat, auto status, and queue confirm are off. Player heads, achievements, deaths, and joins/leaves are on.
- **Bedrock:** live chat is Java-only, so it's hidden when every linked server in the Discord server is Bedrock. Bedrock players use a Steve head; with player heads off they get `•`.
- **Live chat:** pick a channel in `/settings` to turn it on; turn it off from the same panel.
- **Saved sessions:** configuring a server also saves its session in the owner's DMs, so DM commands work right away.

## Hosting

Atercord is one Node.js 20+ process and doesn't use a database. Download a build from [Releases](https://github.com/RiFiT3/Atercord-Discord-Bot/releases), extract it, and double-click `Start Atercord` for your OS—it asks for your bot token and prints an invite link. Keep the terminal open while it runs.

If macOS blocks the start file, right-click it and choose **Open**. You can also run it yourself:

```bash
npm install
BOT_TOKEN=your-token npm start
```

### Free host setup

1. Upload the files or connect the GitHub repo. Pick Node.js 20+ and use `npm start` as the start command (or `node bot.js`). Install command: `npm install`.
2. Add `BOT_TOKEN` in your host's environment variables or secrets. Don't paste the token into `bot.js`.
3. Set `PORT` only if the host asks for a port or health check (the health route is `/health`). Many bot hosts don't need one.
4. Start the bot. If the host asks for a start file, use `start.sh` or `start.bat`; the repo already has the files most panels look for.
5. After it connects, copy the invite link from the logs and invite the bot.
6. Finish setup in Discord with `/configure session:<cookie> ...`.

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

Use 256 MB RAM or more if you can, and run one copy per token. On a persistent disk, `atercord-links.json` and `atercord-settings.json` survive restarts; on temporary storage they get wiped. If `/configure` says the session can't be verified, that host's IP is probably blocked by Aternos—grab a fresh cookie and try another host or a small VPS.

## Privacy and security

- Your Aternos cookie is stored in `atercord-links.json` on the machine running the bot and used only to talk to Aternos. `/unlink` removes the linked server and its cookie.
- Discord server preferences live in `atercord-settings.json`. Delete both JSON files to wipe all saved data when self-hosting.
- Only give a hosting panel your bot token. Never share your Discord or Aternos password.
- If something goes wrong or you have an idea, open an [issue](https://github.com/RiFiT3/Atercord-Discord-Bot/issues) or ask in the [support server](https://discord.gg/ZQJWE6qv7k).

## Credits

Inspired by [Sleeyax's Aternos Discord Bot](https://github.com/sleeyax/aternos-discord-bot), which got me into this. Not affiliated with Aternos, Mojang, or Discord.

MIT licensed. See [LICENSE](LICENSE).
