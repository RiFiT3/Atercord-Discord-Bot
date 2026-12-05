#!/bin/sh
set -eu
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Install Node.js 20 or newer from https://nodejs.org"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Installing dependencies. This only happens the first time..."
  npm install
fi

printf 'Paste your Discord bot token: '
IFS= read -r BOT_TOKEN
if [ -z "$BOT_TOKEN" ]; then
  echo "No token was entered."
  exit 1
fi
export BOT_TOKEN

printf '\nStarting Atercord. The invite link will appear below after it connects.\n'
printf 'Keep this terminal open while the bot is running.\n\n'
exec npm start
