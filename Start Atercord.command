#!/bin/sh
set -u

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
SCRIPT_PATH=$SCRIPT_DIR/$(basename -- "$0")
APP_DIR=$SCRIPT_DIR

pause() {
  printf '\nPress Enter to close...'
  IFS= read -r _ || true
}

die() {
  printf '\n%s\n' "$1" >&2
  pause
  exit 1
}

on_int() {
  printf '\nStopped.\n'
  pause
  exit 130
}

# Double-clicking a .sh often runs it without a terminal. Reopen it in one.
if [ ! -t 0 ] || [ ! -t 1 ]; then
  if [ "${ATERCORD_RELAUNCHED:-0}" != "1" ]; then
    export ATERCORD_RELAUNCHED=1
    for term in x-terminal-emulator gnome-terminal konsole xfce4-terminal mate-terminal lxterminal xterm; do
      command -v "$term" >/dev/null 2>&1 || continue
      case "$term" in
        gnome-terminal) exec "$term" -- "$SCRIPT_PATH" ;;
        xfce4-terminal) exec "$term" --execute "$SCRIPT_PATH" ;;
        *) exec "$term" -e "$SCRIPT_PATH" ;;
      esac
    done
  fi
  msg="Atercord needs a terminal window. Open a terminal and run: sh \"$SCRIPT_PATH\""
  if command -v zenity >/dev/null 2>&1; then
    zenity --error --text="$msg" >/dev/null 2>&1 || true
  elif command -v xmessage >/dev/null 2>&1; then
    xmessage "$msg" >/dev/null 2>&1 || true
  fi
  exit 1
fi

trap on_int INT

if [ ! -f "$APP_DIR/bot.js" ]; then
  die "bot.js is missing. Extract the Atercord archive again and run the start file from that folder."
fi

if ! command -v node >/dev/null 2>&1; then
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "https://nodejs.org/en/download" >/dev/null 2>&1 &
  elif command -v open >/dev/null 2>&1; then
    open "https://nodejs.org/en/download" >/dev/null 2>&1 &
  fi
  die "Node.js 20 or newer is required. Install it from https://nodejs.org/en/download and run this again."
fi

NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || printf '0')
case "$NODE_MAJOR" in
  ''|*[!0-9]*) NODE_MAJOR=0 ;;
esac
if [ "$NODE_MAJOR" -lt 20 ]; then
  die "Node.js 20 or newer is required. You have $(node -v 2>/dev/null || printf 'an old version')."
fi

if ! command -v npm >/dev/null 2>&1; then
  die "npm is missing. Reinstall Node.js 20 or newer and try again."
fi

cd "$APP_DIR" || die "Could not open $APP_DIR."

if [ ! -d node_modules ]; then
  printf 'Installing dependencies. This only happens the first time...\n'
  npm install || die "npm install failed. Fix the error above and run this again."
fi

printf 'Paste your Discord bot token: '
if ! IFS= read -r BOT_TOKEN; then
  printf '\n'
  die "No token was entered."
fi
if [ -z "$BOT_TOKEN" ]; then
  die "No token was entered."
fi
export BOT_TOKEN

printf '\nStarting Atercord. The invite link will appear below after it connects.\n'
printf 'Keep this terminal open while the bot is running.\n\n'
npm start
STATUS=$?
printf '\nAtercord stopped.\n'
pause
exit "$STATUS"
