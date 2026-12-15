#!/usr/bin/env node
import { createHash } from 'node:crypto';
import zlib from 'node:zlib';
/* ============================================================================
   ATERCORD
   ----------------------------------------------------------------------------
   STEP 1 — PASTE YOUR BOT TOKEN
   Paste the token anywhere inside the box below, on any line. Labels, quotes,
   and extra spaces around it are fine. You can also set BOT_TOKEN in your
   hosting panel. The bot never prints or writes the token.

   STEP 2 — RUN IT
   npm install
   npm start

   Aternos note: Aternos protects its pages with Cloudflare. This bot uses the
   wreq-js Chrome TLS fingerprint for Aternos HTTP and live console WebSocket
   traffic. curl-impersonate is only used when wreq-js cannot load, and plain
   HTTPS is the final fallback. If Aternos blocks the host IP, run the bot on a
   VPS or another network.
   ========================================================================== */

import {
  Client, GatewayIntentBits, SlashCommandBuilder, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder, ChannelSelectMenuBuilder, ChannelType,
  PermissionFlagsBits, MessageFlags, Options,
  ModalBuilder, TextInputBuilder, TextInputStyle, AuditLogEvent,
} from 'discord.js';
import WebSocket from 'ws';
import net from 'node:net';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import vm from 'node:vm';
import http from 'node:http';
import { pathToFileURL } from 'node:url';

/*  ╔══════════════════════════════════════════════════════════════════════════════════════════════╗
    ║
    ║  PASTE BOT TOKEN ANYWHERE INSIDE THIS BOX.
    ║
    ║
    ║
    ║
    ║
    ║
    ║
    ╚══════════════════════════════════════════════════════════════════════════════════════════════╝
*/
// Accept a token with labels, quotes, spaces, or extra text around it. The box
// at the top is the intended place, but .env/token files and environment
// variables work too.
const TOKEN_PATTERN = /(?:mfa\.[A-Za-z0-9_-]{80,}|[A-Za-z0-9_-]{23,28}\.[A-Za-z0-9_-]{6,7}\.[A-Za-z0-9_-]{27,40})/;
const TOKEN_PATTERN_GLOBAL = new RegExp(TOKEN_PATTERN.source, 'g');

function cleanTokenText(value) {
  const text = String(value || '');
  const match = text.match(TOKEN_PATTERN);
  return match ? match[0] : text.replace(/^[\s"']+|[\s"']+$/g, '').trim();
}

function tokenFromFiles() {
  // Optional convenience files. They are read-only; the bot never writes them.
  for (const file of ['.env', 'token.txt', 'token', 'bot-token.txt']) {
    try {
      const text = fs.readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
      const matches = text.match(TOKEN_PATTERN_GLOBAL);
      if (matches?.length) return matches[matches.length - 1];
    } catch {}
  }
  return '';
}

function tokenFromSource() {
  // Last resort: a token pasted into the box at the top of this file, or into
  // any other comment or string in this file.
  try {
    const source = fs.readFileSync(new URL(import.meta.url), 'utf8');
    const matches = source.match(TOKEN_PATTERN_GLOBAL);
    return matches?.length ? matches[matches.length - 1] : '';
  } catch {
    return '';
  }
}

const TOKEN_ENV_KEYS = ['BOT_TOKEN', 'DISCORD_TOKEN', 'DISCORD_BOT_TOKEN'];

function tokenFromEnv() {
  for (const key of TOKEN_ENV_KEYS) {
    const raw = process.env[key];
    if (!raw) continue;
    let value = String(raw).trim();
    if (value.toLowerCase().startsWith('export ')) value = value.slice(7).trim();
    const equals = value.indexOf('=');
    if (equals > 0 && value.slice(0, equals).trim().toUpperCase() === key) {
      value = value.slice(equals + 1).trim();
    }
    const token = cleanTokenText(value);
    if (token) return token;
  }
  return '';
}

const BOT_TOKEN = tokenFromEnv()
  || tokenFromFiles()
  || tokenFromSource();

const PRESENCE = process.env.BOT_PRESENCE || 'Aternos servers • /configure';
// View Channel, Send Messages, Embed Links, Read Message History, and Manage
// Expressions (the last one lets the bot add a guild skin emoji if application
// emojis are unavailable). Keep this in sync with the README invite link.
const BOT_INVITE_PERMISSIONS = '3221310592';
// Some panels expose the public route as SERVER_PORT while PORT stays at 3000.
const PORT = Number(process.env.SERVER_PORT) || Number(process.env.PORT) || 3000;
const EPHEMERAL = MessageFlags.Ephemeral;

// Edition blocks are Discord application emojis so they render inline in
// messages, embed titles, and the select menu. The 32x32 PNGs are embedded to
// keep the icons embedded; they are uploaded once at startup.
const EDITION_FALLBACK = { java: '🌿', bedrock: '🪨' };
const EDITION_EMOJI_FILES = [
  { edition: 'java', name: 'apexion_java', data: 'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAIvklEQVR42s2XW4gk53XHf19du6qrr9PTMz27O7ur1a6ltVZBu1olToyxHIfEksAmAWNjrEQGv5oQYuKQBz8Gkyc9JZBgxWAnYAK5YRKEY0lxYoSsRUu8a3tWexnNTF+m791VXff6vjysZNaSR1bih+Q81Qd/vvPjf+pUnQP/x6H/T8SaLlDq7vPGdsP57S/+6rMfeOrCE6Oby+8sZkF+V6Oh3hK9hxDvSaQJUAqlwCpZ4oO/c/7xSx8/8zelirlh6DoNc737z1/97tMvffO/XkiTTN3V855A3hVACIEQIOXdi37pQ2e2P/q5i391/IHmb4TLCH8V5FIqHNc1LM9kfjt4/jvP/eDzV17c2fuJY/LdQY4E0DTxk8SnH9zynvz8Y18+/2vbf1gteaRxFqcys8I40JxSmYPhQEol0k67UVKF5MbLwy///Z9/9896t8fR2+/6uQD3iqsNV//Qpy986vJT5/7aKAmjyPTU1jUtSRIjTGNqXgVDN4jjGMu2qThOPvd9KfXcSld5cOVbd57+929e+0d/vpJHgYh3nBQIBJefOPvwE7936RvOhv3Qch5L3dDzNI0tz3Zpr63THQ+QwHq1iaWb9GdDhKbh6CZ1r5bOwoWViZxFP7jy0tev/e73//XG9btlhXsr8g4HHrx8av03n7n4lbMXN55J44LFIoh12yiVXZc0THFdF9M0ORj3EUJwcv0EYZowXAzZrLVI05Qoi4njWGpKpKqkSo1KjXA3/9rfPvviH1z//u3pkW346S/9+u9/4gu/8m/tY/VH1pz1NIhjUWiFaVslqq6HRLGMA/wwwDVtTNPCc1yEKsizAqRE0wWH8xFCE+JkZ9swlCmF1LLyhnnp0Y898EeWY+7tvLJ39a2cxr0AnfPlP5ksF7Lm1PK94MAKohXNWh0/DAnQ8SMfpQlkLrHdEq1qg+6wT6FyOuvH6I/6yFzRbrSwTZNFsMS2bS1ThdXvjdNev2tZx9IvAc/9TABNmb1oFbQWs4Wh6xrHtrZIsoySaWJZNjWhYRsGmq5zMB3i2R51r8pktWB/1MVfrWi4HpvNNkmas8zn7B928X2fxXRuKHL8naT7UznvPYxeHGrZ1ZwTJ7dQSPb3DxhNh6R5xsKfUS65NGp1kjShUa4QRD5BFoGAVbiiXW+w1e7QGw0IkwAUDAd9ptMZKgc9M2EnNu/N+VMOlA4LqYwyb/zHG+jHTSYvDLAec9EtA8/yGPpjotRF1w3COETTIE4T8ixjo7GObdmM/TleyWO3d5soCNna3GLxoxn7L72BEDplSvJIgHo518xggP+iT/bhGkKAq9nMBlO0to5uaMiiYHv9GHGaMF3OCCIfy7LYWusgi5xu/4Bur4cQGttbW8goJ/zBnC1qxHGK26pwJIBrOXKy9Hn88jmuHAwJJ5Lltw6RHYvKJ0+RhQm9UQ/PLrHdPk6zVme6nDMPZrxy7VWkn7J4fY5VK6EryeGwR+YbmH6ZqpNQcg1M27aOBDix0WK2DLm+N0IFOQ801ujuTQnRmOyNOX68Q7aWc+3WDjf3dllvtsilZDofIwqwUxNxICkmKbmSJKMM4euU6x6YOiXbJoiTo0swmC3liU6DqmsxbLbIVyNSLafoKu587cfwiZxSbCCHAdlFOFwcEgQhFbOE57qM/THZLKM6MwizHNewOHd/C02TjPwEPc/xo1g7EkCpglWY0/Istt2U16chjYpDEGXkmcnw2wMcVUW3MuLNGMdysFOD4EZEks8RKue+TptBf0HNMfGqHmuNMtNFSJSkhIslplsRRwJYpqkKIXjlxwdsrVVoehUiCi49dJq93piDYYBvuWzoku63Z6RWhN5ZI7tTcF/FJFhJlCVpei4Pv2+T1364R3e4IM9yzm+38XG4tdc/2oGkyHSUpNNuADq90YwwTgjTfQRw/nSb4XRKJKFpuSRZRrI741itTLVaIXJaZIsZhqnYuTOk5tVJ0hjHtSlZBv1AMV2u5JEfou7hQhsMfequw8P3bZAlGVGSsVxFFFKS5Tnbm22EhLJr8sDJDmVTpz+YMBj7OLZFs+Yw91eMFiFSFjQqNpNlyA/3RqypBY+dbR/tgKlp2Uazgh8l3Dkc8eiD2+QSbvUOQUrCNGcwGyMVOJaJ55g4joUVZ5zdbjGcTJj5MYVSGJrOWt3BdUrsHi5QuqBcWmPpr47ugu1OfXMVRXI6jfJ6rWJVHclqFVEIB9dRCFlQFBJQRGlBKgs6zRpJVjCcBfQmC/xVxPtPb9KPTaZxwXA8QNM1NlrVPM0KKwiz40f+jrdaTVk29N86tVnXD2d+vIxS7VSnKbq+pLXW4lTDJopjLr7vJLu9IbNliKab7A+mBGHM2eMtPNdCSUUmBUt/RcOzZXc0z7ySZQVxyveu73+xPwuu/EyAq7d6Ly8S9RePnDtxf7tuPbR7MBEGItZFqs1mUxHEGbMgJMsLautbFEqh8hypoNWo0KyWcUo2uYL50me5DGLLME3btPRIir/8p5dvfHSnO/7PI0eyt8YloWk8/sjpSxdOdb5aq609vJx0ieIkPbG5bs2WPkIq2ve/n8VshpXOma1ShIKybaFrIJFpf+IbjWpZ60+D167eGX722u7hdZT6+SOZJgTyTYXnedpHPvjoUx/o8I08KzynVEp3+xOjVnW1tXKJ/eGcAoiSjLJb4mA4zS3dkFWvbNmGlt8cBp954erNvwvjVL415r99RH/HZqTumY6TJFU7N3d3bg78Z7c3G5pG8eHxdCW2mrX4zPamttGsiDu9MVIqadt64lmGlRmOvrLqX3n+5WtPvrqz/1qWF0oTAvW/W0xACA0p73bOhTOd+z9y4fTXt9vlX9aFxDZK+U5vwipYGSc3WvhJ/r1/eOX1p3feGNx6u5u/2Gr2ZuEU4Dq2+Nhj5568eHr9OccyWhM/JIrz4Y1B8Mzzr+78S5plSrxJ/wuvZu/2fmys1cqXz6z/adUrq+dfu/3H45kfHlXn/9fx34TLkv3Q3nzRAAAAAElFTkSuQmCC' },
  { edition: 'bedrock', name: 'apexion_bedrock', data: 'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAI+klEQVR42s2XS28b1xXH//fOi8O3KA4foigxJAUxSKzYCYQ0leMkQBZOAzTbpqsWXRUNUhTdtOiHKBokH6Kbov4ABQIYfUSGaiOWZUeRRImiLHI4pMh5P+900VhwYhVVigLtWc3i4s7v/s8599w/8D8O7jKLCCGglCKOYwCAIAh0bW3te6+88srvZ7NZ37KsfQAxAFBK/7sAhBDEcYw4jiGKIu10OjeuX7/+B13Xf8nzfPXtt9/+YSqV+v50On3kuu5x/BUlIQSEkH9/uMtQJhIJur6+/rrv+x93Op0X19fXcfv27fDk5IQmk0nWaDT4TCaDfr+/PRgMPnjw4MFtTdPY0we4tAJPU4uiSFdXV6/fuHHjj1euXPlVtVot9ft9V9d1OhqNOEIIUVWVbm5uMlmWvaWlpYU33njjRxzHvdfr9XYkSep7nhd/c98LAb6xgCqK8tqbb755K51O/7pUKlUA+J999hnhOE4IgoBEUYTJZALLsqAoCmk0GvxkMmGGYQSnp6e1999//8ftdvs9TdPum6Z5EkXRhSBfU0CSJNLpdDbW1tZuEUJ+k8/nK61Wy9/d3SVbW1u8IAikWq1if38fnudhY2MD5XIZlmVhNBrB8zwCgBsOh4wxFiwtLdWGw+FPCCHvybK8bVlW/5vpOMcpl8uvtdvt37Xb7fVsNoudnR2X4zgxiiJqGAYymQyef/55bG9vQ5IkyLKM2WwGnucRRRF0XQfHcdjY2EAQBNjZ2YFlWey5557z4zhOaJoGwzDujMfjn+/t7f31yX/5Jx+1Wu1TVVVFy7JcWZbFZDKZ0HUd4/EYiqKA4ziEYYhKpYJ79+7BMAxcvXoVTxSRZRn5fB6GYeDs7AydTgdRFNHj4+OELMuM4zh/MpmsE0I+BSA9AwDgIJfLtU3TFPv9Pq1UKlhdXYUgCJAkCY8fP4brurh58yYqlQq2trbQaDTg+z5WV1chyzIePXqE6XSK5eVlbG5uQpZlaJqG4XBICSFi+M84eDoF5wCe5wlBEPDr6+tsOBwiCAKsrq4inU6j2+2iXC4jiiJsbW2B4zhkMhl4noeFhQU8ePAA4/EYb731FizLguu6EEURX375JVKpFBzHgSiKKBaLvGmagqZpzwKkUilYloXNzU1Uq1UoioLhcAhN02DbNlqtFlKpFOI4xueffw5JkjAcDnF6eopXX30V29vbODw8hCRJsG0b9+/fR7vdhiiKYIyBUgrbthFF0cVd0Gg0PlxbWyuYphl3u10yGAwgSRJ834eu6ygUCrh79y44jkOtVoNt25ifn0exWMR0OsX+/j42NzdhmiZs24bjOAjDELquYzabwXGcOJ1Ok9FodOZ53kfPAFBKPxRFsSDLchxFEZlOp5hOp+A4DgsLC5BlGYQQ7OzsYDgcIpPJgBACRVHQ6/XwxRdfoFqtIp1OQ9M0ZDIZTKdTmKaJubk51Gq12LZtwhg7M03zHOB8cly5cgWmaWI8HsP3fYiiiEKhgHa7DcMw8PDhQyiKAkIIGGMwTRNBEODWrVs4ODhAq9WC7/vY29tDGIZwXReCIGBlZQWpVAqHh4fQdR2GYeDCItR1HXNzc5hMJiiXywAAVVVhmiaSySTCMMSdO3dQrVZRLpdxfHyMo6MjyLKMRCKBw8NDaJqGVCqFYrEITdPgui4kSUIURVhcXEQcx3j8+DFM08QzCliWBc/zznMOAJVKBYQQTKdT5PN51Ot1TKdTTCYTCIJwfhkNBgMkEgkUi0UQQnB8fAxKKQRBgOd5iOMYg8EAs9kMtVrtawqcAzDGkM/nIYoiRqMRwjBEqVTCtWvXIEkSNE1DrVbDtWvXEEURgiCAKIpoNBpot9twXRdRFIHjOJTLZWSzWXAcB9M0z/eq1WqwLOviFBBCsL29DcMwUK/XwRjDw4cPkU6nIUkSEokE9vb24DgOlpeXYRgGdnd30Wg0EIYhZFlGEARIJBLI5/M4OjpCFEVoNptgjEFVVXieB9d1L54F8/Pzey+//HLL9312cHBAKaXIZDLnp3ddF5VKBUtLS+j1elBVFYIgwPd9JJNJiKIIwzAQhiEAQJZlLCwsYDKZwLZtiKLIRFGkp6en+2dnZ+1nUvCkfeI4Bs/zWF5eRjKZhO/7WFxcxPXr10EpRbfbRavVwsrKCiilWF5ehiiK53XDcRxyuRwMw0Cv10M2m0W9XkepVEIqlQLP8xfXQKVSge/7OD09BcdxoJRiZWUFo9EI9+/fh2VZaDabaDabODk5OZ9+nucBAMIwRD6fh+u6cF0Xuq6DUoogCNDv93F0dARVVVGv1//lTfhTRVHylmURjuPIaDSCaZrIZrPnOZ5MJphMJmg0GqhWq3AcB4wxJBIJaJqGIAjQbDbh+z4URcHCwgKOj4/h+z4EQYgVRYnCMNSGw+EnzyhwdnbWVFWVL5VKfhzHLI5jmKYJQRDwzjvvYH5+HisrK1AUBbu7uxAEAYIgYDweQ1VV8DyPRCKBMAwRhiEURYHjOJhMJngyjk9OTnhd15sXKuC67p/iOF5zHGfZNE0iSZKbSqWorutEURTouo6DgwMUi0VIkgRVVWFZFnzfR6lUQhiGsG0bhmHA8zzYto3xeMyq1aqXzWaFs7MzXhCEO5Zl/cBxnP6Fr2JKKcnlct9ljH3cbrevep6H2WzmJ5NJ3jRNGoYhcrkcXnrpJcxmM2xvb0MUxfN+Z4whnU7DdV3GGAsLhYKYSqVwdHR0z7KsD1zX/QtjLL7Ms5y+8MIL3+l0Op/0er2rhBDYtu3bts2LokifvOv6/T5kWQbP80in01BVlaXT6ZAxJmYyGYRheE/TtJ+Zpvm3OI7Zt/YFkiTRcrm8USgUPqrX61dzuRy63a7LGBNLpRI9OTmB4zhwHIcB8A3DSCwuLsJ13XuDweBDXdf/HEUR+4+MydOGQhAEqijK67lc7mOe51/8qiXDIAioqqosiiJ+OBxCFMXtubm5D7rd7u0gCNilbN9lrdlXNULT6fTrc3Nzvy0UCtfCMHwyvu/atv0L27ZvA7iUI/rW8bShEASBtlqtd5vN5t9lWX6XPuVIL+MH/6/iH1/OrU4smnDYAAAAAElFTkSuQmCC' },
];
const editionEmojis = { java: null, bedrock: null };

function setEditionEmoji(edition, emoji) {
  if (!(edition in editionEmojis) || !emoji?.id || !emoji?.name) return;
  editionEmojis[edition] = { id: String(emoji.id), name: String(emoji.name) };
}

function editionEmojiMarkup(edition) {
  const emoji = editionEmojis[edition];
  return emoji ? `<:${emoji.name}:${emoji.id}>` : (EDITION_FALLBACK[edition] || EDITION_FALLBACK.java);
}

// ---------------------------------------------------------------------------
// Small display helpers
// ---------------------------------------------------------------------------
function formatAddress(raw, preferred = '') {
  const address = String(raw || '').trim();
  const hint = String(preferred || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/:\d+$/, '');
  if (!hint || address.toLowerCase() !== hint.toLowerCase()) return address;
  return hint;
}

const CODE_CHARS = '0123456789abcdefklmnorx';
const AMP_LEADING = new RegExp(`^(?:&[${CODE_CHARS}])+`, 'i');
const AMP_WORD = new RegExp(`(\\s)&[${CODE_CHARS}](?=[A-Za-z0-9_])`, 'g');
const AMP_HEX = /&#x?([0-9a-f]{6})(?![0-9a-f])/gi;

function stripMinecraftFormatting(value) {
  return String(value ?? '')
    .replace(/\u00a7([0-9a-fk-orx])/gi, '')
    .replace(/\u00c2\u00a7([0-9a-fk-orx])/gi, '')
    .replace(AMP_HEX, '')
    .replace(AMP_LEADING, '')
    .replace(AMP_WORD, '$1')
    .replace(/[\u00a7\u00c2]/g, '');
}

function formatMotd(value) {
  return stripMinecraftFormatting(value).replace(/[\t\r]+/g, ' ').replace(/ {2,}/g, ' ').trim();
}

const STATUS_WORDS = /^(?:online|offline|starting|stopping|restarting|loading|preparing|saving|in queue|queued|unknown|sleeping|crashed|session expired)$/i;
const STATUS_BADGE = /[●•○◌◦◍◎◉◯⬤⚫⚪🟢🟡🔴🟠🔵🟣⏳⌛]\s*(?:online|offline|starting|stopping|restarting|loading|preparing|saving|in queue|queued|unknown|sleeping|crashed|session expired)\s*[.…]*/giu;
const STATUS_SYMBOLS = /^[\s●•○◌◦◍◎◉◯⬤⚫⚪]+/u;
// Aternos sometimes puts its coloured status badge ("● Online",
// "○ Loading..") into the version or software slot. The badge is not a
// version, so remove it and keep any real text around it.
function stripStatusBadge(value) {
  return stripMinecraftFormatting(value)
    .replace(STATUS_BADGE, ' ')
    .replace(STATUS_SYMBOLS, '')
    .replace(/\s+/g, ' ')
    .trim();
}
// Aternos appends a loader version to some Java cards, for example
// "Fabric 26.2 (0.20.1)". The loader number is not useful in the bot's status.
const LOADER_SUFFIX = /\s*\(\s*\d[\d.]*\s*\)\s*$/;
function stripLoaderSuffix(value) {
  return String(value || '').replace(LOADER_SUFFIX, '').trim();
}
function cleanVersion(value) {
  const clean = stripLoaderSuffix(stripStatusBadge(value));
  if (!clean || STATUS_WORDS.test(clean.replace(/[.\s]+$/, '').trim())) return '';
  return clean;
}
function cleanSoftware(value) {
  const clean = stripLoaderSuffix(stripStatusBadge(value));
  if (!clean || STATUS_WORDS.test(clean.replace(/[.\s]+$/, '').trim())) return '';
  return clean;
}
// Aternos sometimes combines the software and version into one label. Keep
// them separate so a later real version does not get printed twice.
function splitSoftwareVersion(software, version) {
  const cleanSw = cleanSoftware(software);
  const cleanVer = cleanVersion(version);
  const match = cleanSw.match(/^([A-Za-z][A-Za-z0-9 +._-]*?)\s+(\d[\d.\w() -]*)$/);
  if (!match) return { software: cleanSw, version: cleanVer };
  return { software: match[1].trim(), version: cleanVer || cleanVersion(match[2]) };
}

function decodeEntities(value) {
  return String(value || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function cleanPlayerName(name) {
  return formatMotd(name || '').replace(/[^\p{L}\p{N}_ ]/gu, '').trim().slice(0, 16);
}

function serverEdition(source = {}) {
  const text = `${source?.software || ''} ${source?.version || ''} ${source?.softwareName || ''}`.toLowerCase();
  if (/\bbedrock\b|pocketmine|nukkit|geyser/.test(text)) return 'bedrock';
  if (Number(source?.port || source?.serverPort || 0) === 19132) return 'bedrock';
  return 'java';
}

function editionAddress(address, source = {}) {
  return `${editionEmojiMarkup(serverEdition(source))} \`${address}\``;
}

function editionEmojiOption(source = {}) {
  const edition = serverEdition(source);
  return editionEmojis[edition] || EDITION_FALLBACK[edition];
}

async function ensureEditionEmojis(client) {
  if (!client?.application) return;
  let existing;
  try {
    existing = await client.application.emojis.fetch();
  } catch (err) {
    console.warn('[bot] could not read application emojis:', err?.code || err?.message);
    return;
  }
  // The same fetch also warms the skin-head catalog. Without this, the first
  // chat from every new player waits for another emoji listing.
  cacheAppHeadEmojiCatalog(existing, client);
  for (const item of EDITION_EMOJI_FILES) {
    let emoji = existing.find((candidate) => candidate.name === item.name);
    if (!emoji) {
      try {
        emoji = await client.application.emojis.create({
          attachment: Buffer.from(item.data, 'base64'),
          name: item.name,
        });
        existing.set(emoji.id, emoji);
        console.log(`[bot] uploaded edition emoji ${emoji.name}.`);
      } catch (err) {
        console.warn(`[bot] could not upload ${item.name} emoji:`, err?.message || err);
        continue;
      }
    }
    setEditionEmoji(item.edition, emoji);
  }
}

// ---------------------------------------------------------------------------
// Aternos client
// ---------------------------------------------------------------------------
class AternosError extends Error {
  constructor(code, message, retryable = false) {
    super(message);
    this.name = 'AternosError';
    this.code = code;
    this.retryable = retryable;
  }
}

const CHROME_ARGS = [
  '--ciphers', 'TLS_AES_128_GCM_SHA256,TLS_AES_256_GCM_SHA384,TLS_CHACHA20_POLY1305_SHA256,ECDHE-ECDSA-AES128-GCM-SHA256,ECDHE-RSA-AES128-GCM-SHA256,ECDHE-ECDSA-AES256-GCM-SHA384,ECDHE-RSA-AES256-GCM-SHA384,ECDHE-ECDSA-CHACHA20-POLY1305,ECDHE-RSA-CHACHA20-POLY1305,ECDHE-ECDSA-AES128-SHA,ECDHE-RSA-AES128-SHA,AES128-GCM-SHA256,AES256-GCM-SHA384,AES128-SHA,AES256-SHA',
  '-H', 'sec-ch-ua: "Chromium";v="116", "Not)A;Brand";v="24", "Google Chrome";v="116"',
  '-H', 'sec-ch-ua-mobile: ?0',
  '-H', 'sec-ch-ua-platform: "Windows"',
  '-H', 'Upgrade-Insecure-Requests: 1',
  '-H', 'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
  '-H', 'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  '-H', 'Sec-Fetch-Site: none',
  '-H', 'Sec-Fetch-Mode: navigate',
  '-H', 'Sec-Fetch-User: ?1',
  '-H', 'Sec-Fetch-Dest: document',
  '-H', 'Accept-Encoding: gzip, deflate, br',
  '-H', 'Accept-Language: en-US,en;q=0.9',
  '--http2', '--http2-no-server-push', '--compressed',
  '--tlsv1.2', '--alps', '--tls-permute-extensions',
  '--cert-compression', 'brotli',
];

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36';

let curlBinCache;
function curlBinary() {
  if (curlBinCache !== undefined) return curlBinCache;
  const candidates = [process.env.CURL_IMPERSONATE_BIN, '/usr/local/bin/curl-impersonate-chrome', '/usr/bin/curl-impersonate-chrome', '/opt/curl-impersonate/curl-impersonate-chrome'].filter(Boolean);
  let found = candidates.find((candidate) => { try { return fs.existsSync(candidate); } catch { return false; } }) || '';
  if (!found) {
    const which = spawnSync('which', ['curl-impersonate-chrome'], { encoding: 'utf8' });
    found = String(which.stdout || '').trim().split('\n')[0] || '';
  }
  curlBinCache = found;
  if (!found) console.warn('[aternos] curl-impersonate-chrome not found; wreq-js will be preferred.');
  return found;
}

let activeCurl = 0;
const curlWaiters = [];
function acquireCurlSlot() {
  if (activeCurl < 3) { activeCurl++; return Promise.resolve(); }
  return new Promise((resolve) => curlWaiters.push(resolve));
}
function releaseCurlSlot() {
  const next = curlWaiters.shift();
  if (next) next(); else activeCurl = Math.max(0, activeCurl - 1);
}

function runCurl(url, cookies, headers = {}, timeoutMs = 9000) {
  const binary = curlBinary();
  if (!binary) return Promise.resolve('');
  const args = [
    ...CHROME_ARGS,
    '-4', '-sL', '--connect-timeout', '3', '-m', String(Math.max(2, Math.ceil(timeoutMs / 1000))), url,
    '-H', `Cookie: ${cookies.join('; ')}`,
  ];
  for (const [key, value] of Object.entries(headers)) {
    if (value !== undefined && value !== null) args.push('-H', `${key}: ${value}`);
  }
  return acquireCurlSlot().then(() => new Promise((resolve) => {
    let settled = false;
    let output = '';
    let proc = null;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        if (proc) {
          proc.stdout?.removeAllListeners();
          proc.stderr?.removeAllListeners();
          proc.removeAllListeners();
          if (!proc.killed) proc.kill('SIGKILL');
        }
      } catch {}
      releaseCurlSlot();
      resolve(value);
    };
    const timer = setTimeout(() => finish(output), timeoutMs + 500);
    try {
      proc = spawn(binary, args, { stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      finish('');
      return;
    }
    proc.stdout?.on('data', (chunk) => {
      output += chunk.toString('utf8');
      if (output.length > 2_500_000) finish(output);
    });
    proc.on('error', () => finish(output));
    proc.on('close', () => finish(output));
  }));
}

let wreqModule;
let wreqUnavailable = false;
let wreqLoadPromise = null;
async function loadWreq() {
  if (wreqModule) return wreqModule;
  if (wreqUnavailable) return null;
  // Status, live chat, and console setup can all request the TLS client at
  // startup. Cache the in-flight import so the module and its ready log run
  // only once instead of once per concurrent caller.
  if (!wreqLoadPromise) {
    wreqLoadPromise = (async () => {
      try {
        wreqModule = await import('wreq-js');
        console.log('[aternos] browser TLS client ready (wreq-js).');
        return wreqModule;
      } catch (err) {
        wreqUnavailable = true;
        console.warn('[aternos] wreq-js unavailable; trying curl-impersonate or plain HTTPS:', err.code || err.message);
        return null;
      } finally {
        wreqLoadPromise = null;
      }
    })();
  }
  return wreqLoadPromise;
}

async function runWreq(url, cookies, headers = {}, timeoutMs = 9000) {
  const wreq = await loadWreq();
  if (!wreq) return null;
  try {
    const res = await wreq.fetch(url, {
      browser: 'chrome',
      os: 'windows',
      timeout: Math.max(2000, timeoutMs),
      redirect: 'follow',
      maxResponseSize: 2_500_000,
      headers: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cookie': cookies.join('; '),
        'Cache-Control': 'no-cache',
        ...headers,
      },
    });
    return { body: await res.text(), status: res.status, finalUrl: res.url };
  } catch (err) {
    console.warn('[aternos] browser-TLS request failed:', err.code || err.message);
    return null;
  }
}

// Many users can ask for a status update at the same time. Aternos and
// Cloudflare do not like a burst of hundreds of requests, so every outbound
// Aternos request goes through this small FIFO gate. The queue is bounded and
// excess work is rejected quickly instead of growing memory without limit.
const ATERNOS_CONCURRENCY = Math.max(1, Math.min(32, Number(process.env.ATERNOS_CONCURRENCY) || 8));
const ATERNOS_QUEUE_LIMIT = Math.max(ATERNOS_CONCURRENCY, Math.min(2000, Number(process.env.ATERNOS_QUEUE_LIMIT) || 250));
const ATERNOS_QUEUE_TIMEOUT_MS = Math.max(5_000, Math.min(120_000, Number(process.env.ATERNOS_QUEUE_TIMEOUT_MS) || 60_000));
let activeAternosRequests = 0;
const aternosWaiters = [];

function acquireAternosSlot() {
  if (activeAternosRequests < ATERNOS_CONCURRENCY) {
    activeAternosRequests += 1;
    return Promise.resolve();
  }
  if (aternosWaiters.length >= ATERNOS_QUEUE_LIMIT) {
    return Promise.reject(new AternosError('BUSY', 'The bot is handling a lot of Aternos requests right now. Please try again in a moment.', true));
  }
  return new Promise((resolve, reject) => {
    const waiter = { resolve, reject, timer: null };
    waiter.timer = setTimeout(() => {
      const index = aternosWaiters.indexOf(waiter);
      if (index !== -1) aternosWaiters.splice(index, 1);
      reject(new AternosError('BUSY', 'Aternos is taking longer than usual to respond. Please try again in a moment.', true));
    }, ATERNOS_QUEUE_TIMEOUT_MS);
    waiter.timer.unref?.();
    aternosWaiters.push(waiter);
  });
}

function releaseAternosSlot() {
  const next = aternosWaiters.shift();
  if (next) {
    clearTimeout(next.timer);
    next.resolve();
    return;
  }
  activeAternosRequests = Math.max(0, activeAternosRequests - 1);
}

async function runFetch(url, cookies, headers = {}, timeoutMs = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cookie': cookies.join('; '),
        'Cache-Control': 'no-cache',
        ...headers,
      },
    });
    return { body: await res.text(), status: res.status, finalUrl: res.url };
  } catch (err) {
    return { body: '', status: 0, error: err.name === 'AbortError' ? 'timeout' : err.message };
  } finally {
    clearTimeout(timer);
  }
}

function browserReplyOk(result) {
  // Empty 2xx replies are valid for some Aternos action endpoints (notably
  // stop/restart). Treating them as a failure caused an unnecessary curl/plain
  // fallback and made a single /stop fail intermittently.
  return Boolean(result)
    && result.status >= 200
    && result.status < 400
    && (!result.body || !isChallenge(result.body));
}

async function requestNow(url, cookies, headers = {}, timeoutMs = 9000) {
  // A real browser TLS/HTTP2 fingerprint passes Aternos' Cloudflare checks.
  // Keep using wreq-js whenever it is installed, even if one attempt fails.
  // Dropping to plain HTTPS is what triggered the intermittent /stop failure.
  const wreq = await loadWreq();
  if (wreq) {
    let lastBrowser = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const result = await runWreq(url, cookies, headers, timeoutMs);
      if (browserReplyOk(result)) return result;
      lastBrowser = result;
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 180));
    }
    return lastBrowser || { body: '', status: 0, finalUrl: url, error: 'browser-tls-failed' };
  }

  // wreq-js is not installed or could not load. Try curl-impersonate, then
  // plain HTTPS as the last resort.
  let curlBody = '';
  if (curlBinary()) {
    curlBody = await runCurl(url, cookies, headers, timeoutMs);
    if (curlBody && !isChallenge(curlBody)) return { body: curlBody, status: 200, finalUrl: url };
  }

  const plain = await runFetch(url, cookies, headers, timeoutMs);
  if (plain.body && !isChallenge(plain.body)) return plain;
  if (curlBody) return { body: curlBody, status: 200, finalUrl: url };
  return plain;
}

async function request(url, cookies, headers = {}, timeoutMs = 9000) {
  await acquireAternosSlot();
  try {
    return await requestNow(url, cookies, headers, timeoutMs);
  } finally {
    releaseAternosSlot();
  }
}

// Users paste the session in many shapes: the bare value, a full `Cookie:`
// header, document.cookie, a DevTools Application -> Cookies table, an
// EditThisCookie / Cookie-Editor JSON export, or a cookies.txt line. Accept all
// of them and keep only the ATERNOS_SESSION value instead of rejecting the
// paste because it also contains other cookies.
const SESSION_COOKIE_NAME = 'aternos_session';

function cleanSessionValue(raw) {
  let value = String(raw ?? '').trim();
  value = value.replace(/^["'`]+|["'`]+$/g, '');
  // Cookie editors sometimes URL-encode the value.
  if (/%[0-9a-f]{2}/i.test(value)) {
    try { value = decodeURIComponent(value); } catch {}
  }
  return value.replace(/[\s;]+/g, '');
}

function looksLikeSession(value) {
  return typeof value === 'string'
    && value.length >= 16
    && value.length <= 1024
    && /^[A-Za-z0-9._~+/=%-]+$/.test(value);
}

function sessionFromJson(text) {
  const trimmed = text.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return { parsed: false };
  let json;
  try { json = JSON.parse(trimmed); } catch { return { parsed: false }; }
  const list = Array.isArray(json) ? json : (Array.isArray(json?.cookies) ? json.cookies : null);
  if (list) {
    const hit = list.find((entry) => String(entry?.name ?? entry?.Name ?? '').toLowerCase() === SESSION_COOKIE_NAME);
    return { parsed: true, found: Boolean(hit), value: hit ? cleanSessionValue(hit.value ?? hit.Value) : '', cookieCount: list.length };
  }
  if (json && typeof json === 'object') {
    const key = Object.keys(json).find((name) => name.toLowerCase() === SESSION_COOKIE_NAME);
    if (key) return { parsed: true, found: true, value: cleanSessionValue(json[key]) };
    return { parsed: true, found: false, cookieCount: Object.keys(json).length };
  }
  return { parsed: true, found: false };
}

function extractSessionCookie(text) {
  const json = sessionFromJson(text);
  if (json.parsed) return json;

  let cookieCount = 0;
  for (const line of text.split(/\r?\n/)) {
    const raw = line.trim();
    if (!raw) continue;
    // Netscape cookies.txt: domain, flag, path, secure, expiry, name, value.
    const tabbed = raw.split('\t').map((cell) => cell.trim());
    if (tabbed.length >= 7 && tabbed[5].toLowerCase() === SESSION_COOKIE_NAME) {
      return { found: true, value: cleanSessionValue(tabbed[6]) };
    }
    // A row that starts with the name, whatever spacing the table copy used.
    const named = raw.match(/^ATERNOS_SESSION(?:\s+|\t+)(\S+)/i);
    if (named) return { found: true, value: cleanSessionValue(named[1]) };
    // DevTools table (tabs, or runs of spaces when pasted from a terminal).
    const cells = tabbed.length >= 2 ? tabbed : raw.split(/\s{2,}/).map((cell) => cell.trim());
    if (cells.length >= 2) {
      cookieCount += 1;
      if (cells[0].toLowerCase() === SESSION_COOKIE_NAME) {
        return { found: true, value: cleanSessionValue(cells[1]) };
      }
    }
    // `Cookie:` header, document.cookie, or a single NAME=value pair.
    const pairs = [...raw.matchAll(/(?:^|[;,\s"'[{])ATERNOS_SESSION\s*[=:]\s*["']?([^;"'\s}\],]+)/gi)];
    if (pairs.length) {
      return { found: true, value: cleanSessionValue(pairs[pairs.length - 1][1]) };
    }
  }

  const bare = cleanSessionValue(text);
  if (looksLikeSession(bare)) return { found: true, value: bare };
  return { found: false, cookieCount };
}

function normalizeSession(raw) {
  const text = String(raw ?? '');
  if (!text.trim()) {
    throw new AternosError('INVALID_INPUT', 'Paste your ATERNOS_SESSION cookie, or the whole cookie list, to link the server.');
  }
  const result = extractSessionCookie(text);
  if (!result.found) {
    const count = Number(result.cookieCount) || 0;
    throw new AternosError('INVALID_INPUT', count
      ? `I found ${count} cookie${count === 1 ? '' : 's'} in that paste, but none named ATERNOS_SESSION. It is HttpOnly, so some exports leave it out: open DevTools -> Application -> Cookies -> https://aternos.org and copy the Value beside ATERNOS_SESSION.`
      : 'No ATERNOS_SESSION cookie was found in that paste. Copy it from DevTools -> Application -> Cookies -> https://aternos.org, or paste the whole Cookie request header.');
  }
  if (!looksLikeSession(result.value)) {
    throw new AternosError('INVALID_INPUT', 'The ATERNOS_SESSION value in that paste looks incomplete (it should be about 100 characters). Copy it again from aternos.org.');
  }
  return result.value;
}


function normalizeServerCookie(raw) {
  let text = String(raw || '').trim();
  const explicit = [...text.matchAll(/ATERNOS_SERVER=([^;\s"']+)/gi)];
  if (explicit.length) text = explicit[explicit.length - 1][1];
  return text.replace(/^ATERNOS_SERVER=/i, '').replace(/;.*$/, '').replace(/^["']|["']$/g, '').trim();
}

function canonicalAddress(raw) {
  let value = String(raw || '').trim().toLowerCase();
  value = value.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  value = value.replace(/:25565$/, '');
  if (!value) return '';
  if (!value.includes('.') && !value.includes(':')) value = `${value}.aternos.me`;
  return value;
}

function generateSec() {
  const random = () => crypto.randomBytes(8).toString('hex').slice(0, 11).padEnd(11, '0');
  const key = `${random()}00000`;
  const val = `${random()}00000`;
  return { sec: `${key}:${val}`, key, val };
}

function decodeLabel(label) {
  return stripMinecraftFormatting(label)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ').trim();
}

function statusFromVisibleLabel(label) {
  const lower = String(label || '').toLowerCase();
  if (lower.includes('crash') || lower.includes('error')) return 'crashed';
  if (lower.includes('saving') || lower.includes('save world')) return 'saving';
  if (lower.includes('stopp')) return 'stopping';
  if (lower.includes('restart')) return 'restarting';
  if (lower.includes('queue') || lower.includes('waiting') || lower.includes('confirm')) return 'queue';
  if (lower.includes('preparing') || lower.includes('prepare')) return 'preparing';
  if (lower.includes('starting') || lower.includes('booting')) return 'starting';
  if (lower.includes('loading') || lower.includes('load world')) return 'loading';
  if (lower.includes('offline')) return 'offline';
  if (lower.includes('online')) return 'online';
  return '';
}

function extractVisibleStatus(html) {
  if (!html) return null;
  // Aternos renders the live status in span.statuslabel-label. The lastStatus
  // object on the page can lag behind the visible label during transitions,
  // so read the rendered label first.
  const match = String(html).match(/<([a-z0-9]+)\b[^>]*class=["'][^"']*\bstatuslabel-label\b[^"']*["'][^>]*>([\s\S]*?)<\/\1>/i);
  if (!match) return null;
  const label = decodeLabel(match[2]);
  if (!label) return null;
  return { label };
}

function mapStatus(lastStatus, html = '') {
  const raw = lastStatus && typeof lastStatus === 'object' ? lastStatus : null;
  const statusValue = raw?.status;
  const code = statusValue === undefined || statusValue === null || statusValue === '' ? NaN : Number(statusValue);
  const label = decodeLabel(raw?.label || raw?.lang || '');
  const lower = label.toLowerCase();
  // `lang` is Aternos' stable English status key; `label` is localized. Check
  // both so translated queue/preparing labels still map correctly.
  const langLower = decodeLabel(raw?.lang || '').toLowerCase();
  const words = (lower + ' ' + langLower).trim();
  const classText = decodeLabel(raw?.class || '').toLowerCase();
  const withLabel = (status, fallback) => ({ status, rawStatus: label || fallback });
  const queueData = raw && (
    raw.queue === true ||
    (typeof raw.queue === 'string' && raw.queue.trim() !== '' && raw.queue !== '0') ||
    (raw.queue && typeof raw.queue === 'object' && Object.keys(raw.queue).length > 0)
  );

  // The rendered label is the most current view of the server state.
  const visible = extractVisibleStatus(html);
  if (visible) {
    // Use the rendered label only. Aternos uses the generic CSS class
    // "loading" for stopping, saving, preparing, and loading alike, so feeding
    // that class back in would make a localized label say "Loading ..." for
    // every transition. The localized raw status code/label below is better.
    const mappedVisible = statusFromVisibleLabel(visible.label);
    if (mappedVisible) return withLabel(mappedVisible, visible.label);
  }

  // Aternos sometimes keeps a stale numeric code while the visible label/class
  // already says what is happening (for example code 3 while "Saving ...").
  // Transition words win over the numeric code for that reason; plain
  // online/offline still falls through to the code below.
  if (words.includes('crash') || classText.includes('crash')) return withLabel('crashed', 'Crashed');
  if (words.includes('saving') || words.includes('save world') || classText.includes('saving')) return withLabel('saving', 'Saving ...');
  if (words.includes('stopp') || classText.includes('stopp')) return withLabel('stopping', 'Stopping ...');
  if (words.includes('restart') || classText.includes('restart')) return withLabel('restarting', 'Restarting ...');
  if (words.includes('queue') || words.includes('waiting') || words.includes('confirm')) return withLabel('queue', 'In Queue');
  if (words.includes('preparing') || words.includes('prepare') || classText.includes('preparing')) return withLabel('preparing', 'Preparing ...');
  if (words.includes('starting') || words.includes('booting')) return withLabel('starting', 'Starting ...');
  if (words.includes('loading') || words.includes('load world')) return withLabel('loading', 'Loading ...');
  if (words.includes('offline')) return withLabel('offline', 'Offline');
  if (words.includes('online')) return withLabel('online', 'Online');

  if (code === 0) return withLabel('offline', 'Offline');
  if (code === 1) return withLabel('online', 'Online');
  if (code === 2) return withLabel('starting', 'Starting ...');
  if (code === 3) return withLabel('stopping', 'Stopping ...');
  // 5 is Aternos' genuine saving code (confirmed in the console sample:
  // status:5, lang:"saving"). Removing it made a saving server look unknown.
  if (code === 5) return withLabel('saving', 'Saving ...');
  if (code === 6) return withLabel('loading', 'Loading ...');
  if (code === 7) return withLabel('crashed', 'Crashed');
  // Code 10 is used for both Preparing and the queue. Only trust the queue
  // marker when the label itself did not tell us this is Preparing.
  if (code === 10) return queueData ? withLabel('queue', 'In Queue') : withLabel('preparing', 'Preparing ...');
  if (queueData) return withLabel('queue', 'In Queue');
  // The CSS queue class is a last-resort hint. Aternos reuses generic classes
  // during transitions, so never let it override an explicit status.
  if (classText.includes('queue') || classText.includes('confirm')) return withLabel('queue', 'In Queue');

  if (!Number.isNaN(code)) return withLabel('unknown', `Unknown status (${code})`);
  if (raw) return withLabel('unknown', 'Unknown');

  if (/status[\s-]online/i.test(html)) return { status: 'online', rawStatus: 'Online' };
  if (/status[\s-]saving/i.test(html)) return { status: 'saving', rawStatus: 'Saving ...' };
  if (/status[\s-]stopping/i.test(html)) return { status: 'stopping', rawStatus: 'Stopping ...' };
  if (/status[\s-]restarting/i.test(html)) return { status: 'restarting', rawStatus: 'Restarting ...' };
  if (/status[\s-]preparing/i.test(html)) return { status: 'preparing', rawStatus: 'Preparing ...' };
  if (/status[\s-]starting/i.test(html)) return { status: 'starting', rawStatus: 'Starting ...' };
  if (/status[\s-]loading/i.test(html)) return { status: 'loading', rawStatus: 'Loading ...' };
  if (/status[\s-]queue/i.test(html)) return { status: 'queue', rawStatus: 'In Queue' };
  if (/status[\s-]offline/i.test(html)) return { status: 'offline', rawStatus: 'Offline' };
  return { status: 'unknown', rawStatus: 'Unknown' };
}

function extractBalancedObject(text, startIndex) {
  let depth = 0, inString = false, quote = '', escaped = false;
  for (let i = startIndex; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) inString = false;
      continue;
    }
    if (ch === '"' || ch === "'") { inString = true; quote = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) return text.slice(startIndex, i + 1); }
  }
  return '';
}

function extractLastStatus(html) {
  if (!html) return null;
  for (const marker of ['var lastStatus', 'lastStatus =', 'window.lastStatus', 'const lastStatus', 'let lastStatus']) {
    const idx = html.indexOf(marker);
    if (idx === -1) continue;
    const brace = html.indexOf('{', idx);
    if (brace === -1) continue;
    const raw = extractBalancedObject(html, brace);
    if (!raw) continue;
    try { return JSON.parse(raw); } catch {
      const fields = {};
      for (const key of ['status', 'players', 'slots', 'port', 'countdown']) {
        const m = raw.match(new RegExp(`["']?${key}["']?\\s*:\\s*(-?\\d+)`, 'i'));
        if (m) fields[key] = Number(m[1]);
      }
      for (const key of ['label', 'ip', 'name', 'software', 'version', 'motd', 'dynip', 'id']) {
        const m = raw.match(new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']*)["']`, 'i'));
        if (m) fields[key] = m[1];
      }
      if (Object.keys(fields).length) return fields;
    }
  }
  return null;
}

function extractAjaxToken(html) {
  if (!html) return '';
  // Aternos now builds the token inside an obfuscated inline script instead of
  // writing `AJAX_TOKEN = "..."` in plain text. Evaluate those scripts in a
  // tiny browser-shaped sandbox and read the value back.
  const scripts = [...String(html).matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1])
    .filter((script) => /AJAX_TOKEN|headertoken/i.test(script) && !/\bsrc\s*=/i.test(script));
  for (const script of scripts.slice(0, 8)) {
    try {
      function DocumentType() {}
      const window = {
        Map,
        atob: (value) => Buffer.from(String(value), 'base64').toString('binary'),
        btoa: (value) => Buffer.from(String(value), 'binary').toString('base64'),
        document: {
          doctype: new DocumentType(),
          cookie: '',
          getElementById: () => null,
          querySelector: () => null,
          querySelectorAll: () => [],
        },
        setTimeout: (fn) => { try { if (typeof fn === 'function') fn(); } catch {} return 0; },
        setInterval: () => 0,
        clearTimeout: () => {},
        clearInterval: () => {},
        DocumentType,
      };
      window.window = window;
      window.self = window;
      const sandbox = vm.createContext(window);
      vm.runInContext(script, sandbox, { timeout: 1000 });
      const token = String(window.AJAX_TOKEN || sandbox.AJAX_TOKEN || '').trim();
      if (/^[A-Za-z0-9_-]{8,128}$/.test(token)) return token;
    } catch {}
  }

  // Older pages wrote the token directly. Keep these fallbacks for hosts that
  // still serve the previous panel markup.
  const patterns = [
    /AJAX_TOKEN\s*=\s*['"]([a-zA-Z0-9_-]{8,128})['"]/,
    /headertoken\s*=\s*['"]([a-zA-Z0-9_-]{8,128})['"]/,
    /\?\s*['"]([a-zA-Z0-9]{12,64})['"]\s*:/,
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) return match[1];
  }
  const ternary = html.match(/\?\s*([^:]{1,200}):/);
  if (ternary) {
    const parts = [...ternary[1].matchAll(/['"]([a-zA-Z0-9]+)['"]/g)].map((m) => m[1]);
    if (parts.length) {
      if (ternary[1].includes('.reverse()')) parts.reverse();
      const token = parts.join('');
      if (token.length >= 12 && token.length <= 64) return token;
    }
  }
  return '';
}

function isLoginPage(html) {
  if (!html) return false;
  if (html.includes('var lastStatus') || html.includes('class="servercard')) return false;
  return /<title>[^<]*Login or Sign up/i.test(html) || html.includes('class="login-wrapper') || html.includes('id="login"') || html.includes('action="/go/"');
}

function isChallenge(html) {
  return Boolean(html) && (html.includes('Just a moment...') || html.includes('cf-browser-verification') || html.includes('_cf_chl_opt') || html.includes('Error 1015') || html.includes('Too Many Requests'));
}

function parseServerCards(html) {
  const servers = [];
  const anchor = /<a\b[^>]*class="[^"]*\bservercard\b[^"]*"[^>]*>/gi;
  let match;
  while ((match = anchor.exec(html)) !== null) {
    const attributes = match[0];
    const bodyStart = anchor.lastIndex;
    const closeAt = html.indexOf('</a>', bodyStart);
    const body = html.slice(bodyStart, closeAt === -1 ? Math.min(html.length, bodyStart + 6000) : closeAt);
    const id = (attributes.match(/\bdata-id="([a-zA-Z0-9_-]+)"/i) || attributes.match(/href="\/servers\/([a-zA-Z0-9_-]+)\//i) || [])[1] || '';
    const permission = (attributes.match(/\bdata-permission="([a-zA-Z0-9_-]+)"/i) || [])[1] || '';
    const title = decodeEntities((attributes.match(/\btitle="([^"]*)"/i) || [])[1] || '');
    const nameBlock = body.match(/class="[^"]*server-name[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span|h\d)>/i);
    const rawName = title || decodeLabel(nameBlock ? nameBlock[1] : '');
    if (!rawName && !id) continue;
    const serverAddress = rawName ? canonicalAddress(rawName) : '';
    if (!serverAddress) continue;
    if (servers.some((s) => s.serverAddress === serverAddress || (id && s.serverCookie === id))) continue;
    const sw = body.match(/class="[^"]*server-software-name[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
    const ver = body.match(/class="[^"]*server-software-version[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
    const softwareLabel = cleanSoftware(sw ? decodeLabel(sw[1]) : '');
    const split = softwareLabel.match(/^([A-Za-z][A-Za-z0-9 +._-]*?)\s+(\d[\d.\w() -]*)$/);
    const software = split ? split[1].trim() : softwareLabel;
    // Aternos replaces the version pill with "○ Loading.." while booting.
    // The real version is often still in the combined software label, so do
    // not let the badge hide it.
    const version = cleanVersion(ver ? decodeLabel(ver[1]) : '') || cleanVersion(split ? split[2].trim() : '');
    const portMatch = body.match(/\.aternos\.me:(\d{4,5})\b/i) || attributes.match(/\.aternos\.me:(\d{4,5})\b/i) || body.match(/id="port"[^>]*>\s*(\d{4,5})/i);
    const badge = body.match(/statusplayerbadge[^"]*"[^>]*>\s*(\d+)\s*\/\s*(\d+)/i);
    const status = mapStatus(null, attributes + body);
    servers.push({
      id,
      serverCookie: id,
      accessCookie: permission,
      name: serverAddress,
      serverAddress,
      displayAddress: formatAddress(serverAddress, rawName.includes('.') ? rawName : `${rawName}.aternos.me`),
      software,
      version,
      port: portMatch ? portMatch[1] : '',
      status: status.status,
      rawStatus: status.rawStatus,
      playersOnline: badge ? Number(badge[1]) : 0,
      maxPlayers: badge ? Number(badge[2]) : 20,
    });
  }
  return servers;
}

function parseAternosQueue(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (!Object.keys(raw).length) return null;
  const number = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
  return {
    position: number(raw.position),
    count: number(raw.count),
    percentage: number(raw.percentage),
    minutes: number(raw.minutes),
    pending: typeof raw.pending === 'string' ? raw.pending : '',
    time: typeof raw.time === 'string' ? raw.time : '',
  };
}

function detectQueueConfirm(html, lastStatus, mappedStatus) {
  if (mappedStatus !== 'queue') return false;
  const queue = parseAternosQueue(lastStatus?.queue);
  const words = [lastStatus?.lang, lastStatus?.label, queue?.pending]
    .map((value) => decodeLabel(value || ''))
    .join(' ')
    .toLowerCase();
  // Aternos marks the front of the queue as pending:"ready" and shows the
  // Confirm Now button at that point. Some locales use "confirm" instead.
  if (/\b(?:confirm|ready)\b/.test(words)) return true;
  // The rendered page keeps the Confirm Now button in the queueing action
  // group. It is only visible once Aternos is ready for the click. Use this as
  // a fallback for localized pages where lang/label are not in English.
  const actions = [...String(html || '').matchAll(/class=["'][^"']*\bserver-actions\b[^"']*["'][^>]*>/gi)]
    .map((match) => match[0])
    .filter((tag) => /\bqueueing\b/i.test(tag));
  if (!actions.length) return false;
  const hidden = /\b(?:hidden|d-none)\b|display\s*:\s*none|visibility\s*:\s*hidden|aria-hidden=["']true/i;
  if (actions.every((tag) => hidden.test(tag))) return false;
  const button = String(html || '').match(/<[^>]*\bid=["']confirm["'][^>]*>/i);
  if (!button) return false;
  return !hidden.test(button[0]);
}

function pageToState(html, lastStatus) {
  if (!lastStatus || typeof lastStatus !== 'object') {
    throw new AternosError('PARSE_ERROR', 'Aternos returned an unreadable server page. Try again in a moment.', true);
  }
  const mapped = mapStatus(lastStatus, html);
  const queue = parseAternosQueue(lastStatus.queue);
  const queueConfirm = detectQueueConfirm(html, lastStatus, mapped.status);
  const port = Number(lastStatus.port) || 25565;
  const parsedSoftware = splitSoftwareVersion(
    decodeLabel(lastStatus.software || ''),
    decodeLabel(lastStatus.version || ''),
  );
  return {
    status: mapped.status,
    rawStatus: mapped.rawStatus,
    playersOnline: Number(lastStatus.players) || 0,
    maxPlayers: Number(lastStatus.slots) || 20,
    software: parsedSoftware.software,
    version: parsedSoftware.version,
    motd: formatMotd(decodeLabel(lastStatus.motd || '')),
    serverIp: lastStatus.ip || '',
    serverPort: port,
    dynip: lastStatus.dynip || '',
    countdown: Number.isFinite(Number(lastStatus.countdown)) ? Number(lastStatus.countdown) : null,
    queue,
    queueConfirm,
    serverId: lastStatus.id || '',
    name: lastStatus.name || '',
    raw: lastStatus,
  };
}

class AternosClient {
  constructor() {
    this.tokenCache = new Map();
    this.locks = new Map();
  }

  rememberToken(key, token) {
    if (!token) return;
    const now = Date.now();
    for (const [name, entry] of this.tokenCache) {
      if (now - entry.at > 120_000) this.tokenCache.delete(name);
    }
    this.tokenCache.delete(key);
    this.tokenCache.set(key, { token, at: now });
    while (this.tokenCache.size > TOKEN_CACHE_LIMIT) {
      this.tokenCache.delete(this.tokenCache.keys().next().value);
    }
  }

  async withLock(key, fn) {
    const previous = this.locks.get(key) || Promise.resolve();
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    const next = previous.then(() => gate);
    this.locks.set(key, next);
    await previous;
    try { return await fn(); }
    finally {
      release();
      if (this.locks.get(key) === next) this.locks.delete(key);
    }
  }

  cookiesFor(creds, sec) {
    const cookies = [`ATERNOS_SESSION=${normalizeSession(creds.sessionCookie)}`];
    const server = normalizeServerCookie(creds.serverCookie);
    if (server) cookies.push(`ATERNOS_SERVER=${server}`);
    if (sec) cookies.push(`ATERNOS_SEC_${sec.key}=${sec.val}`);
    return cookies;
  }

  async fetchPage(creds) {
    const sec = generateSec();
    const url = `https://aternos.org/server/?_=${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const res = await request(url, this.cookiesFor(creds, sec), {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Referer': 'https://aternos.org/servers/',
    }, 9000);
    const html = res.body || '';
    if (isLoginPage(html)) throw new AternosError('INVALID_SESSION', 'Aternos session expired or invalid. Please re-link with a fresh ATERNOS_SESSION cookie.');
    if (isChallenge(html)) throw new AternosError('RATE_LIMITED', 'Aternos is rate-limiting requests. Wait a minute and try again.', true);
    if (!html) throw new AternosError('EMPTY_RESPONSE', 'Aternos did not respond. This host may be blocked by Cloudflare; try again or use a different host/network.', true);
    const lastStatus = extractLastStatus(html);
    if (!lastStatus) throw new AternosError('PARSE_ERROR', 'Could not read the server page. The session may be invalid.', true);
    const state = pageToState(html, lastStatus);
    const token = extractAjaxToken(html);
    return { html, state, token, finalUrl: res.finalUrl || url };
  }

  async getState(creds) {
    const page = await this.fetchPage(creds);
    if (page.token) {
      const key = `${normalizeSession(creds.sessionCookie).slice(0, 12)}:${normalizeServerCookie(creds.serverCookie)}`;
      this.rememberToken(key, page.token);
    }
    return { ...page.state, token: page.token };
  }

  async discoverServers(rawSession) {
    const session = normalizeSession(rawSession);
    const sec = generateSec();
    const cookies = [`ATERNOS_SESSION=${session}`, `ATERNOS_SEC_${sec.key}=${sec.val}`];
    const url = `https://aternos.org/servers/?_=${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const res = await request(url, cookies, { 'Cache-Control': 'no-cache, no-store, must-revalidate', 'Pragma': 'no-cache' }, 10000);
    const html = res.body || '';
    if (isLoginPage(html)) throw new AternosError('INVALID_SESSION', 'This ATERNOS_SESSION cookie is invalid or expired. Log in to aternos.org and copy a fresh one.');
    if (isChallenge(html)) throw new AternosError('RATE_LIMITED', 'Aternos is rate limiting this IP. Wait a minute and try again.', true);
    if (!html) throw new AternosError('EMPTY_RESPONSE', 'Aternos did not respond while listing servers. This host may be blocked by Cloudflare.', true);
    const servers = parseServerCards(html);
    if (servers.length === 0) {
      const lastStatus = extractLastStatus(html);
      if (lastStatus) {
        const state = pageToState(html, lastStatus);
        const addr = canonicalAddress(lastStatus.ip || (lastStatus.name ? `${lastStatus.name}.aternos.me` : ''));
        if (addr) {
          return [{
            id: lastStatus.id || '',
            serverCookie: lastStatus.id || '',
            name: addr,
            serverAddress: addr,
            displayAddress: formatAddress(addr, lastStatus.name || lastStatus.ip || ''),
            software: state.software,
            version: state.version,
            port: String(state.serverPort || ''),
            status: state.status,
            rawStatus: state.rawStatus,
            playersOnline: state.playersOnline,
            maxPlayers: state.maxPlayers,
            dynip: state.dynip,
          }];
        }
      }
    }
    if (servers.length === 0) {
      const addr = html.match(/([a-zA-Z0-9_-]{2,48})\.aternos\.me/i);
      const idMatch = html.match(/data-id="([a-zA-Z0-9_-]+)"/i);
      if (addr) {
        servers.push({
          id: idMatch ? idMatch[1] : '',
          serverCookie: idMatch ? idMatch[1] : '',
          name: `${addr[1].toLowerCase()}.aternos.me`,
          serverAddress: `${addr[1].toLowerCase()}.aternos.me`,
          status: 'unknown', rawStatus: 'Unknown',
        });
      }
    }
    return servers;
  }

  async getToken(creds, force = false) {
    const key = `${normalizeSession(creds.sessionCookie).slice(0, 12)}:${normalizeServerCookie(creds.serverCookie)}`;
    if (!force) {
      const cached = this.tokenCache.get(key);
      if (cached && Date.now() - cached.at < 120_000) return cached.token;
    }
    const page = await this.fetchPage(creds);
    if (page.token) this.rememberToken(key, page.token);
    if (page.token) return page.token;

    // The token script sits in the panel's global markup. If the server page
    // did not contain it, read the server list before giving up.
    const sec = generateSec();
    const url = `https://aternos.org/servers/?_=${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const res = await request(url, this.cookiesFor(creds, sec), {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Referer': 'https://aternos.org/server/',
    }, 9000);
    const token = extractAjaxToken(res.body || '');
    if (token) this.rememberToken(key, token);
    return token;
  }

  buildActionUrl(action, serverCookie, extra = '') {
    const endpoints = {
      start: 'server/start',
      restart: 'server/restart',
      stop: 'server/stop',
      confirm: 'server/confirm-queue',
    };
    const endpoint = endpoints[action] || `server/${action}`;
    const params = new URLSearchParams();
    // Current panel sends only access-credits on start. headstart, confirmed,
    // watchedAd, and acceptEula are gone.
    if (action === 'start') params.set('access-credits', 'false');
    if (serverCookie) params.set('SERVER', serverCookie);
    if (extra) for (const [key, value] of Object.entries(extra)) params.set(key, String(value));
    return `https://aternos.org/ajax/${endpoint}?${params.toString()}`;
  }

  classifyResponse(raw, action = '') {
    let data = null;
    try { data = JSON.parse(raw); } catch {}
    if (!data) {
      const text = String(raw || '').trim();
      if (!text) {
        // Some Aternos stop/restart endpoints answer with an empty 2xx body.
        // runAction handles that case using the HTTP status.
        return { kind: 'fail', message: 'Aternos returned an empty response.' };
      }
      if (/^(?:ok|success|true)$/i.test(text)) return { kind: 'ok' };
      if (isLoginPage(text)) return { kind: 'fail', code: 'INVALID_SESSION', message: 'Aternos session expired. Re-link your cookie.' };
      if (isChallenge(text)) return { kind: 'fail', code: 'RATE_LIMITED', message: 'Aternos is rate-limiting this host. Try again later.' };
      const lowerText = text.toLowerCase();
      const looksHtml = /<\s*(?:!doctype|html|head|body|script|div|span|p|br)\b/i.test(text);
      const failureWords = /\b(?:fail(?:ed|ure)?|error|unable|cannot|can't|invalid|denied|reject(?:ed)?|expired)\b/;
      if (!looksHtml && text.length <= 500 && !failureWords.test(lowerText)) {
        if (/\balready\b/.test(lowerText) && /(?:running|started|online|starting|loading|queue)/.test(lowerText)) {
          return { kind: 'ok', message: text.slice(0, 300) };
        }
        if (action === 'start' && /\b(?:queue|queued|waiting|preparing|starting|loading|restarting)\b/.test(lowerText)) {
          return { kind: 'ok', message: text.slice(0, 300) };
        }
      }
      // Aternos sometimes answers an expired AJAX token with a short HTML/plain
      // error page instead of JSON. Treat that as a retryable token failure.
      if (/\b(?:invalid|expired|missing|bad)\b[^.]{0,30}\btoken\b|\btoken\b[^.]{0,30}\b(?:invalid|expired|missing|bad)\b/i.test(text)) {
        return { kind: 'token', message: text.slice(0, 300) };
      }
      return { kind: 'fail', message: 'Aternos returned an unexpected response.' };
    }
    if (data.success === true || data.success === 1 || String(data.success).toLowerCase() === 'true') return { kind: 'ok', data };
    const status = String(
      data?.data?.status || data?.data?.error || data?.status || data?.error?.code || data?.error || data?.message || ''
    ).toLowerCase();
    const message = data?.data?.message || data?.data?.error || data?.message || data?.error?.message || data?.error || status || 'Aternos rejected the action.';
    const combined = `${status} ${message}`.toLowerCase();
    if (['ok', 'success', 'already', 'prepared'].includes(status) || status.includes('inline') || status.includes('already') || status.includes('prepared')) return { kind: 'ok', data, message };
    // Some Aternos versions put the useful state only in the message (for
    // example error:"start_failed", message:"Server is already running").
    if (/\balready\b/.test(combined) && /\b(?:running|started|online|starting|loading|queue)\b/.test(combined)) return { kind: 'ok', data, message };
    // A start request that lands while the server is transitioning is not a
    // command failure. It is already doing what /start asked for.
    if (action === 'start'
      && !/\b(?:fail(?:ed|ure)?|error|unable|cannot|can't|invalid|denied|reject(?:ed)?|not)\b/.test(combined)
      && /\b(?:queue|queued|waiting|preparing|starting|started|loading|online|restarting)\b/.test(combined)) return { kind: 'ok', data, message };
    if (action === 'restart'
      && !/\b(?:fail(?:ed|ure)?|error|unable|cannot|can't|invalid|denied|reject(?:ed)?|not)\b/.test(combined)
      && /\b(?:restarting|restarted)\b/.test(combined)) return { kind: 'ok', data, message };
    // Stopping an already-stopped server is a success, not an Aternos error.
    if (action === 'stop' && /\b(?:not running|not started|not online|already (?:stopped|stopping|offline)|stopping|stopped|offline)\b/.test(combined)) {
      return { kind: 'ok', data, message };
    }
    // If Aternos rejects a cached token, re-run the action with a fresh page
    // token instead of showing a confusing failure.
    if (/\b(?:invalid|expired|missing|bad)\b[^.]{0,30}\btoken\b|\btoken\b[^.]{0,30}\b(?:invalid|expired|missing|bad)\b/.test(combined)) {
      return { kind: 'token', data, message };
    }
    if (status.includes('update') || status.includes('version')) return { kind: 'update', data, message };
    if (status.includes('eula') || /\beula\b/.test(combined)) return { kind: 'eula', data, message };
    if (['ad', 'ads', 'adblock', 'video', 'confirm', 'wait', 'waiting', 'queue_confirm', 'reward', 'popup', 'advertisement'].includes(status) || /\b(ad|confirm|wait|queue|reward|popup|video)\b/.test(status)) return { kind: 'confirm', data, message };
    return { kind: 'fail', data, message };
  }

  classifyResult(result, action = '') {
    const parsed = this.classifyResponse(result?.raw, action);
    if (parsed.kind === 'ok' || parsed.kind === 'token') return parsed;
    // Aternos answers a rotated AJAX token with HTTP 418 and an empty
    // {"success":false,"error":null,"data":null} body. The first action after
    // a fresh setup often gets this once, then succeeds with a new token.
    if (Number(result?.status) === 418) {
      return { ...parsed, kind: 'token', staleToken: true };
    }
    return parsed;
  }

  async rawAction(creds, action, extra = {}, tokenOverride = '') {
    // Aternos rotates/invalidates the AJAX token. Reuse the token from the
    // page fetched at the start of this action, but fetch a fresh one for any
    // confirmation/retry instead of relying on the two-minute cache.
    const token = tokenOverride || await this.getToken(creds, true);
    if (!token) throw new AternosError('NO_TOKEN', 'Could not read the Aternos authorization token. Re-link the server.');
    const serverCookie = normalizeServerCookie(creds.serverCookie);
    const url = this.buildActionUrl(action, serverCookie, extra);
    // The panel replaced the old SEC/TOKEN query pair with the AJAX token in a
    // request header. The browser still carries ATERNOS_SEC_* cookies, so keep
    // creating one per request for compatibility.
    const sec = generateSec();
    const raw = await request(url, this.cookiesFor(creds, sec), {
      'X-Ajax-Token': token,
      'X-Requested-With': 'XMLHttpRequest',
      'Accept': '*/*',
      'Referer': 'https://aternos.org/server/',
      // The panel sends these as a normal same-origin fetch. The wreq
      // defaults describe a top-level navigation, which the new action
      // endpoints can reject.
      'Sec-Fetch-Dest': 'empty',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Site': 'same-origin',
    }, 9000);
    return { raw: raw.body || '', token, status: raw.status };
  }

  async confirmQueue(creds) {
    // Aternos only keeps the queue reservation when the Confirm Now button is
    // accepted within its short window. This uses the same authenticated action
    // endpoint/cookies as start, but never sends a second start request.
    return this.withLock(`action:${normalizeSession(creds.sessionCookie)}`, async () => {
      let lastError = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const token = await this.getToken(creds, attempt > 0);
        if (!token) throw new AternosError('NO_TOKEN', 'Could not read the Aternos authorization token. Re-link the server.', true);
        const result = await this.rawAction(creds, 'confirm', {}, token);
        const raw = String(result.raw || '');
        if (result.status >= 200 && result.status < 300 && !raw.trim()) return { success: true, message: '' };
        if (isLoginPage(raw)) throw new AternosError('INVALID_SESSION', 'This ATERNOS_SESSION cookie is invalid or expired. Re-link the server.');
        if (isChallenge(raw)) throw new AternosError('RATE_LIMITED', 'Aternos is rate limiting this host. Try again later.', true);
        // A 2xx from the confirm endpoint is authoritative. Some Aternos
        // responses are HTML/plain text rather than JSON; do not turn those
        // into a false failure when the queue was actually accepted.
        let structured = null;
        try { structured = JSON.parse(raw); } catch {}
        if (result.status >= 200 && result.status < 300 && !structured) {
          return { success: true, message: '' };
        }
        const parsed = this.classifyResult(result, 'confirm');
        if (parsed.kind === 'ok') return { success: true, message: parsed.message || '' };
        lastError = new AternosError(
          parsed.code || 'CONFIRM_FAILED',
          parsed.message || 'Aternos did not accept the queue confirmation.',
          parsed.kind === 'token' || result.status === 0 || result.status >= 500,
        );
        if (parsed.kind !== 'token' && result.status !== 0 && result.status < 500) break;
        if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 250));
      }
      throw lastError || new AternosError('CONFIRM_FAILED', 'Aternos did not accept the queue confirmation.', true);
    });
  }

  async runAction(creds, action) {
    return this.withLock(`action:${normalizeSession(creds.sessionCookie)}`, async () => {
      let before = await this.fetchPage(creds).catch(() => null);
      let note = '';
      let status = before?.state?.status || 'unknown';
      if (action === 'start' && (status === 'stopping' || status === 'saving')) {
        // Sending /start while Aternos is still shutting the previous instance
        // down is rejected. Wait for it to actually go offline, then start.
        note = 'waiting-for-stop';
        const offline = await this.waitForOffline(creds, 30_000).catch(() => false);
        if (!offline) {
          return {
            success: false,
            code: 'STILL_STOPPING',
            message: 'The server is still ' + status + '. Wait for it to finish, then run `/start` again.',
          };
        }
        before = await this.fetchPage(creds).catch(() => before);
        status = before?.state?.status || 'unknown';
      }
      if (action === 'start' && status === 'online') return { success: true, message: 'already-online', state: before.state };
      if (action === 'start' && ['starting', 'loading', 'preparing', 'queue', 'restarting'].includes(status)) return { success: true, message: 'already-starting', state: before.state };
      if (action === 'stop' && (status === 'offline' || status === 'crashed')) return { success: true, message: 'already-offline', state: before.state };
      if (['starting', 'loading', 'preparing', 'queue', 'restarting'].includes(status)) note = 'starting';
      let result = await this.rawAction(creds, action, {}, before?.token || '');
      // A 2xx with no JSON body is still an accepted action. Some Aternos
      // endpoints (including start behind certain proxies) return an empty
      // body instead of {"success":true}.
      if (!String(result.raw || '').trim() && result.status >= 200 && result.status < 300) {
        return { success: true, message: '', note, state: before?.state };
      }
      let parsed = this.classifyResult(result, action);
      let rounds = 0;
      let staleTokenRetries = 0;
      while (parsed.kind !== 'ok' && parsed.kind !== 'fail' && rounds < 3) {
        if (parsed.kind === 'token' && parsed.staleToken) {
          if (staleTokenRetries >= 1) {
            parsed = { ...parsed, kind: 'fail' };
            break;
          }
          staleTokenRetries += 1;
        }
        rounds++;
        if (parsed.kind === 'confirm') {
          // runAction already holds this server's action lock, so send the
          // confirm request directly instead of re-entering confirmQueue().
          await this.rawAction(creds, 'confirm').catch(() => null);
          result = await this.rawAction(creds, action);
          parsed = this.classifyResult(result, action);
        } else if (parsed.kind === 'eula') {
          // The panel accepts the EULA by repeating the start request with
          // acceptEula=true; there is no separate EULA endpoint anymore.
          result = await this.rawAction(creds, action, { acceptEula: 'true' });
          parsed = this.classifyResult(result, action);
        } else if (parsed.kind === 'update') {
          result = await this.rawAction(creds, action, { dismissUpdate: 'true' });
          parsed = this.classifyResult(result, action);
        } else if (parsed.kind === 'token') {
          // No tokenOverride here: rawAction fetches a fresh page and a fresh
          // AJAX token before retrying the action once.
          result = await this.rawAction(creds, action);
          parsed = this.classifyResult(result, action);
        } else break;
      }
      if (parsed.kind === 'ok') return { success: true, message: parsed.message || '', note, state: before?.state };
      // Aternos occasionally returns a stale rejection while the server is
      // already starting (or queued). Verify the real page state before
      // showing a false "command rejected" error to the user.
      let after = await this.fetchPage(creds).catch(() => null);
      let afterStatus = after?.state?.status || '';
      const stateReached = (value) => action === 'stop'
        ? ['offline', 'crashed', 'stopping', 'saving'].includes(value)
        : action === 'restart'
          ? ['starting', 'loading', 'preparing', 'queue', 'restarting', 'stopping', 'saving'].includes(value)
          : ['online', 'starting', 'loading', 'preparing', 'queue', 'restarting'].includes(value);
      let reached = stateReached(afterStatus);
      // Aternos can take a moment to update lastStatus after accepting a start.
      // Check once more before telling the user the command was rejected.
      if (!reached && action === 'start') {
        await new Promise((resolve) => setTimeout(resolve, 1_500));
        after = await this.fetchPage(creds).catch(() => after);
        afterStatus = after?.state?.status || '';
        reached = stateReached(afterStatus);
      }
      if (reached) {
        const message = action === 'start'
          ? (afterStatus === 'online' ? 'already-online' : afterStatus === 'queue' ? 'queued' : 'already-starting')
          : '';
        return { success: true, message, note, state: after.state };
      }
      return { success: false, message: actionFailureMessage(action, parsed), code: parsed.code };
    });
  }

  async waitForOffline(creds, timeoutMs = 30_000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const page = await this.fetchPage(creds).catch(() => null);
      if (page && ['offline', 'crashed'].includes(page.state.status)) return true;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    return false;
  }

  start(creds) { return this.runAction(creds, 'start'); }
  async stop(creds) {
    // Aternos sometimes rejects the first stop while it is still finishing a
    // start/restart, then accepts the identical request a moment later. Retry
    // here instead of making the user type /stop twice, and check the page
    // between attempts so an already-accepted stop is not sent again.
    let last = null;
    const deadline = Date.now() + 12_000;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const page = await this.fetchPage(creds).catch(() => null);
      const state = page?.state?.status || '';
      if (['offline', 'crashed', 'stopping', 'saving'].includes(state)) {
        // Say what is actually happening instead of starting another stop.
        const message = state === 'offline' || state === 'crashed'
          ? 'already-offline'
          : 'already-stopping';
        return { success: true, message, state: page.state };
      }
      last = await this.runAction(creds, 'stop').catch((err) => ({
        success: false,
        message: err?.message || 'Aternos did not accept the stop request.',
      }));
      if (last.success) return last;
      if (last.code === 'INVALID_SESSION' || /invalid|expired|re-link/i.test(last.message || '')) break;
      if (Date.now() >= deadline) break;
      await new Promise((resolve) => setTimeout(resolve, Math.min(3_000, 700 * (attempt + 1))));
      const check = await this.fetchPage(creds).catch(() => null);
      if (check && ['offline', 'crashed', 'stopping', 'saving'].includes(check.state.status)) {
        return { success: true, message: '', state: check.state };
      }
    }
    return last || { success: false, message: 'Aternos did not accept the stop request. Try again in a moment.' };
  }
  async restart(creds) {
    // /restart on a stopped server should start it, not fail or go through a
    // pointless stop. This also lets the command say "Starting" truthfully.
    const before = await this.fetchPage(creds).catch(() => null);
    const status = before?.state?.status || '';
    if (status === 'offline' || status === 'crashed') {
      const started = await this.runAction(creds, 'start').catch((err) => ({
        success: false,
        message: err?.message || 'Start failed.',
      }));
      // It is a start internally, but the reply should still say "Restarting".
      return { ...started, effectiveAction: 'start', displayAction: 'restart' };
    }
    if (['starting', 'loading', 'restarting'].includes(status)) {
      // A second /restart while the first one is booting must not stop or
      // restart the server again.
      return {
        success: true,
        message: 'already-restarting',
        state: before.state,
        effectiveAction: 'restart',
      };
    }
    // Some Aternos servers reject /restart even though stop + start works.
    // Never let a thrown restart request skip that fallback.
    let direct;
    try {
      direct = await this.runAction(creds, 'restart');
    } catch (err) {
      direct = { success: false, message: err?.message || 'Restart failed.' };
    }
    if (direct.success) return direct;
    const stopped = await this.runAction(creds, 'stop').catch(() => null);
    // A stop takes longer than 2.5 seconds on most Aternos servers. Starting
    // too early fails with "already starting" and looks like restart is broken.
    const offline = await this.waitForOffline(creds, 30_000).catch(() => false);
    if (!offline) {
      return { success: false, message: stopped?.message || 'The server did not stop in time. Try /stop, wait for offline, then /start.' };
    }
    const started = await this.runAction(creds, 'start').catch(() => null);
    if (started?.success) return { success: true, message: '' };
    return { success: false, message: direct.message || stopped?.message || 'Restart failed.' };
  }
}

function actionFailureMessage(action, parsed) {
  const text = String(parsed?.message || '').trim();
  const code = String(parsed?.code || '').toLowerCase();
  const combined = (code + ' ' + text).toLowerCase();
  if (code === 'size' || /^size\b/i.test(text) || /storage.*(?:limit|full)|size limit|4\s*gb/i.test(combined)) {
    return 'Aternos says this server has reached its storage limit. Delete some files or worlds in Aternos, then try again.';
  }
  if (code === 'file' || /^file\b/i.test(text) || /file server is unavailable/i.test(combined)) {
    return 'Aternos cannot access the server files right now. Check status.aternos.org or try again later.';
  }
  if (code === 'wrongversion' || /^wrongversion\b/i.test(text) || /incorrect software version|wrong version/i.test(combined)) {
    return 'Aternos says the installed software version is unavailable. Change the server software/version in Aternos, then try again.';
  }
  if (code === 'eula' || /^eula\b/i.test(text) || /\beula\b/i.test(combined)) {
    return 'Aternos requires the Minecraft EULA to be accepted. Open the Aternos server page, accept it, then run the command again.';
  }
  return text || ('Aternos rejected the ' + action + ' request. Open Aternos to check the server log.');
}

const aternos = new AternosClient();

// ---------------------------------------------------------------------------
// Minecraft status ping
// ---------------------------------------------------------------------------
function writeVarInt(value) {
  const bytes = [];
  let v = value >>> 0;
  do {
    let temp = v & 0x7f;
    v >>>= 7;
    if (v !== 0) temp |= 0x80;
    bytes.push(temp);
  } while (v !== 0);
  return Buffer.from(bytes);
}

function readVarInt(buffer, offset = 0) {
  let value = 0, position = 0, current = 0;
  while (true) {
    if (offset + position >= buffer.length) return null;
    current = buffer[offset + position];
    value |= (current & 0x7f) << (7 * position);
    position++;
    if (position > 5) return null;
    if ((current & 0x80) === 0) break;
  }
  return { value, size: position };
}

function flattenMotd(description) {
  if (description === undefined || description === null) return '';
  if (typeof description === 'string') return description;
  if (typeof description === 'number') return String(description);
  if (Array.isArray(description)) return description.map(flattenMotd).join('');
  if (typeof description === 'object') {
    let text = typeof description.text === 'string' ? description.text : '';
    if (!text && typeof description.translate === 'string') text = description.translate;
    if (Array.isArray(description.with)) text += description.with.map(flattenMotd).join('');
    if (Array.isArray(description.extra)) text += description.extra.map(flattenMotd).join('');
    return text;
  }
  return String(description);
}

function cleanMotd(value) {
  if (value && typeof value === 'object') return cleanMotd(flattenMotd(value));
  return stripMinecraftFormatting(value).replace(/\s+/g, ' ').trim();
}

function isAternosOfflineIndicator(versionName, motd, protocolVersion) {
  const version = String(versionName || '').toLowerCase();
  const text = cleanMotd(motd).toLowerCase();
  const marked = version.includes('aternos') || version.includes('offline') || text.includes('aternos') || text.includes('craft.link/ram') || text.includes('powered by aternos');
  if (marked && (text.includes('this server is offline') || text.includes('server is offline') || text.includes('server offline') || text.includes('online soon') || text.includes('start the server'))) return true;
  if (version.includes('aternos') && !text) return true;
  if (protocolVersion === -1 && version.includes('aternos')) return true;
  return false;
}

function splitHostPort(address, fallbackPort = 25565) {
  let host = String(address || '').trim();
  let port = fallbackPort;
  if (!host) return { host: '', port };
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    if (end !== -1) {
      if (host.slice(end + 1).startsWith(':')) port = Number(host.slice(end + 2)) || port;
      return { host: host.slice(1, end), port };
    }
  }
  const lastColon = host.lastIndexOf(':');
  if (lastColon > -1 && host.indexOf(':') === lastColon) {
    const maybePort = Number(host.slice(lastColon + 1));
    if (Number.isFinite(maybePort) && maybePort > 0) { port = maybePort; host = host.slice(0, lastColon); }
  }
  return { host, port };
}

async function resolveTarget(address, fallbackPort) {
  const { host, port } = splitHostPort(address, fallbackPort);
  if (!host) return null;
  const explicitPort = /:\d+$/.test(String(address)) || String(address).startsWith('[');
  if (!explicitPort) {
    try {
      const records = await Promise.race([
        dns.resolveSrv(`_minecraft._tcp.${host}`),
        new Promise((resolve) => setTimeout(() => resolve([]), 1200)),
      ]);
      if (Array.isArray(records) && records.length) {
        const best = records.sort((a, b) => a.priority - b.priority)[0];
        return { host: best.name, port: best.port };
      }
    } catch {}
  }
  return { host, port };
}

function pingJava(host, port, timeoutMs) {
  return new Promise((resolve) => {
    const started = Date.now();
    let settled = false;
    let buffer = Buffer.alloc(0);
    let handshakeSent = false;
    const socket = new net.Socket();
    const finish = (result) => {
      if (settled) return;
      settled = true;
      try { socket.destroy(); } catch {}
      resolve(result);
    };
    const timer = setTimeout(() => finish({ online: false, error: 'timeout' }), timeoutMs);
    socket.setTimeout(timeoutMs);
    socket.once('timeout', () => { clearTimeout(timer); finish({ online: false, error: 'timeout' }); });
    socket.once('error', (err) => { clearTimeout(timer); finish({ online: false, error: err.code || err.message }); });
    socket.once('close', () => { clearTimeout(timer); finish({ online: false, error: 'closed' }); });
    socket.on('connect', () => {
      const hostBuf = Buffer.from(host, 'utf8');
      const portBuf = Buffer.alloc(2);
      portBuf.writeUInt16BE(port);
      const payload = Buffer.concat([writeVarInt(0), writeVarInt(763), writeVarInt(hostBuf.length), hostBuf, portBuf, writeVarInt(1)]);
      socket.write(Buffer.concat([writeVarInt(payload.length), payload]));
      socket.write(Buffer.from([0x01, 0x00]));
      handshakeSent = true;
    });
    socket.on('data', (chunk) => {
      if (!handshakeSent) return;
      buffer = Buffer.concat([buffer, chunk]);
      const lengthInfo = readVarInt(buffer, 0);
      if (!lengthInfo || buffer.length < lengthInfo.size + lengthInfo.value) return;
      const packet = buffer.subarray(lengthInfo.size, lengthInfo.size + lengthInfo.value);
      const idInfo = readVarInt(packet, 0);
      if (!idInfo || idInfo.value !== 0) { clearTimeout(timer); finish({ online: false, error: 'unexpected packet' }); return; }
      const strLenInfo = readVarInt(packet, idInfo.size);
      if (!strLenInfo) { clearTimeout(timer); finish({ online: false, error: 'bad packet' }); return; }
      const offset = idInfo.size + strLenInfo.size;
      let data;
      try { data = JSON.parse(packet.subarray(offset, offset + strLenInfo.value).toString('utf8')); } catch { data = null; }
      if (!data) { clearTimeout(timer); finish({ online: false, error: 'bad json' }); return; }
      const versionName = data.version?.name || '';
      const motd = cleanMotd(flattenMotd(data.description));
      const fake = isAternosOfflineIndicator(versionName, motd, data.version?.protocol);
      clearTimeout(timer);
      finish({
        online: true, fake, version: versionName, protocol: data.version?.protocol, motd,
        players: {
          online: Number(data.players?.online || 0),
          max: Number(data.players?.max || 0),
          list: Array.isArray(data.players?.sample) ? data.players.sample.map((p) => p?.name).filter(Boolean) : [],
        },
        latency: Date.now() - started, source: 'tcp',
      });
    });
    try { socket.connect(port, host); } catch (err) { clearTimeout(timer); finish({ online: false, error: err.code || err.message }); }
  });
}

async function pingHttp(host, port, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const target = port === 25565 ? host : `${host}:${port}`;
    const res = await fetch(`https://api.mcstatus.io/v2/status/java/${encodeURIComponent(target)}`, { signal: controller.signal, headers: { accept: 'application/json' } });
    if (!res.ok) return { online: false, error: `http ${res.status}` };
    const data = await res.json();
    if (!data || data.online !== true) return { online: false, error: 'api offline' };
    const versionName = data.version?.name_clean || data.version?.name || '';
    const motd = cleanMotd(data.motd?.clean || data.motd?.raw || '');
    const fake = isAternosOfflineIndicator(versionName, motd, data.version?.protocol);
    return {
      online: true, fake, version: versionName, protocol: data.version?.protocol, motd,
      players: {
        online: Number(data.players?.online || 0),
        max: Number(data.players?.max || 0),
        list: Array.isArray(data.players?.list) ? data.players.list.map((p) => p?.name_clean || p?.name).filter(Boolean) : [],
      },
      latency: Number(data.debug?.ping || 0), source: 'mcstatus.io',
    };
  } catch (err) {
    return { online: false, error: err.name === 'AbortError' ? 'timeout' : err.message };
  } finally { clearTimeout(timer); }
}

async function pingMinecraftServer(address, options = {}) {
  const timeoutMs = Number(options.timeoutMs) || 3500;
  const fallbackPort = Number(options.port) || 25565;
  const target = await resolveTarget(address, fallbackPort);
  if (!target?.host) return { online: false, error: 'invalid address', source: 'none' };
  const tcp = await pingJava(target.host, target.port, timeoutMs);
  if (tcp.online && !tcp.fake) return { ...tcp, host: target.host, port: target.port };
  if (tcp.online && tcp.fake) return { online: false, fake: true, version: tcp.version, motd: tcp.motd, players: tcp.players, source: 'tcp', host: target.host, port: target.port, error: 'aternos-offline' };
  if (options.httpFallback !== false) {
    const online = await pingHttp(target.host, target.port, Math.max(timeoutMs, 5000));
    if (online.online && !online.fake) return { ...online, host: target.host, port: target.port };
    if (online.online && online.fake) return { online: false, fake: true, version: online.version, motd: online.motd, players: online.players, source: 'mcstatus.io', host: target.host, port: target.port, error: online.error || 'aternos-offline' };
  }
  return { online: false, error: tcp.error || 'unreachable', source: tcp.source || 'tcp', host: target.host, port: target.port };
}

// ---------------------------------------------------------------------------
// Server links (persisted to a local JSON file)
// ---------------------------------------------------------------------------
const links = new Map();
const userLinkIds = new Map();
let linkSequence = 0;

function newLinkId() {
  linkSequence += 1;
  return `local-${Date.now().toString(36)}-${linkSequence.toString(36)}`;
}

function userProfile(interaction) {
  return {
    discordId: interaction.user.id,
    username: interaction.user.username,
    globalName: interaction.user.globalName || '',
    discriminator: interaction.user.discriminator || '0',
    avatar: interaction.user.avatar || '',
    guildId: interaction.guildId || '',
  };
}

function getActiveLink(discordId) {
  const id = userLinkIds.get(String(discordId));
  return id ? links.get(id) || null : null;
}

function getLink(id) {
  return links.get(String(id)) || null;
}

function linksForUser(discordId) {
  return [...links.values()].filter((link) => String(link.discordId) === String(discordId));
}

function linksForGuild(guildId) {
  return [...links.values()].filter((link) => String(link.guildId || '') === String(guildId || ''));
}

function findLinkByAddressForGuild(discordId, serverAddress, guildId = '') {
  const address = canonicalAddress(serverAddress);
  return [...links.values()].find((link) => (
    String(link.discordId) === String(discordId)
    && String(link.guildId || '') === String(guildId || '')
    && canonicalAddress(link.serverAddress) === address
  )) || null;
}

function saveLink(user, server, session) {
  const guildId = String(user.guildId || '');
  const userLinks = linksForUser(user.discordId);
  // Each guild keeps its own server link, and a DM has one personal link.
  // Links in the same scope are replaced; links in other scopes stay.
  const inScope = userLinks.filter((link) => String(link.guildId || '') === guildId);
  const reusable = inScope.find((link) => (
    canonicalAddress(link.serverAddress) === canonicalAddress(server.serverAddress)
  ));
  const oldLinks = inScope.filter((link) => link.id !== reusable?.id);
  const link = {
    id: reusable ? reusable.id : newLinkId(),
    discordId: user.discordId,
    guildId,
    serverAddress: server.serverAddress,
    displayAddress: server.displayAddress || '',
    serverCookie: server.serverCookie || '',
    sessionCookie: session,
    software: server.software || '',
    version: server.version || '',
    port: server.port || '',
    createdAt: reusable?.createdAt || Date.now(),
  };
  for (const old of [reusable, ...oldLinks].filter(Boolean)) {
    if (old.id !== link.id) {
      stopConsoleForLink(old.id);
      cancelStartNotification(old.id);
      links.delete(old.id);
      statusCache.delete(old.id);
      for (const claim of guildClaims.values()) {
        if (String(claim.linkId) === String(old.id)) {
          saveGuildClaim({ ...claim, linkId: '' });
        }
      }
    }
  }
  // A fresh link or a fresh cookie is the natural retry after a rejected
  // console handshake, so clear any pause for this server.
  const consoleKey = consoleStreamKey(link);
  if (consoleKey) consoleCooldowns.delete(consoleKey);
  links.set(link.id, link);
  // The active-link pointer in JSON storage is for DMs only; each guild's
  // server comes from its verified claim.
  if (!guildId) userLinkIds.set(String(user.discordId), link.id);
  saveLinksFile();
  invalidateStatus(link.id);
  syncConsoleForLink(link);
  for (const oldGuildId of new Set([link.guildId, ...inScope.map((item) => item.guildId)])) {
    if (oldGuildId) syncConsolesForGuild(oldGuildId);
  }
  return { link, replaced: Boolean(oldLinks.length) };
}

function removeLink(discordId, scope = null) {
  const allLinks = linksForUser(discordId);
  const oldLinks = scope === null
    ? allLinks
    : allLinks.filter((link) => String(link.guildId || '') === String(scope));
  if (!oldLinks.length) return false;
  const affectedGuilds = new Set();
  for (const old of oldLinks) {
    stopConsoleForLink(old.id);
    cancelStartNotification(old.id);
    links.delete(old.id);
    statusCache.delete(old.id);
    if (old.guildId) affectedGuilds.add(String(old.guildId));
    for (const claim of guildClaims.values()) {
      if (String(claim.linkId) === String(old.id)) {
        saveGuildClaim({ ...claim, linkId: '' });
      }
    }
  }
  const activeId = userLinkIds.get(String(discordId));
  if (!activeId || oldLinks.some((link) => String(link.id) === String(activeId))) {
    const remaining = linksForUser(discordId).find((link) => !link.guildId);
    if (remaining) userLinkIds.set(String(discordId), remaining.id);
    else userLinkIds.delete(String(discordId));
  }
  saveLinksFile();
  for (const guildId of affectedGuilds) syncConsolesForGuild(guildId);
  return true;
}

function displayAddress(link) {
  return formatAddress(link?.serverAddress, link?.displayAddress || '');
}

// ---------------------------------------------------------------------------
// Per-guild settings
// ---------------------------------------------------------------------------
// The public edition has no database. Keep the tiny settings document on disk
// so channel choices and toggles survive normal bot restarts.
const SETTINGS_FILE = process.env.SETTINGS_FILE || path.join(process.cwd(), 'atercord-settings.json');
const DEFAULT_GUILD_SETTINGS = Object.freeze({
  liveChatChannelId: '',
  playerHeads: true,
  // Achievements, deaths, and join/leave alerts are posted next to normal
  // chat. All are on by default and can be switched off from the live chat
  // settings panel.
  chatAchievements: true,
  chatDeaths: true,
  chatJoins: true,
  autoStatus: false,
  // Queue confirmation is opt-in. When it is off, the bot still reports the
  // queue and tells the user when it is their turn.
  autoConfirm: false,
});
const guildSettings = new Map();

function normalizeGuildSettings(raw = {}) {
  const channel = typeof raw.liveChatChannelId === 'string' ? raw.liveChatChannelId.trim() : '';
  return {
    liveChatChannelId: /^\d{15,22}$/.test(channel) ? channel : '',
    playerHeads: raw.playerHeads !== false,
    chatAchievements: raw.chatAchievements !== false,
    chatDeaths: raw.chatDeaths !== false,
    chatJoins: raw.chatJoins !== false,
    autoStatus: raw.autoStatus === true,
    autoConfirm: raw.autoConfirm === true,
  };
}

// Guild ownership claims live in the same settings document so the public
// edition keeps persisting everything in its existing JSON files.
const guildClaims = new Map();

function normalizeStoredClaim(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const guildId = String(raw.guildId || '').trim();
  const ownerId = String(raw.ownerId || '').trim();
  if (!guildId || !ownerId) return null;
  return {
    guildId,
    ownerId,
    code: String(raw.code || '').trim().toUpperCase(),
    verified: raw.verified === true,
    codeDelivered: raw.codeDelivered === true,
    linkId: String(raw.linkId || ''),
    failedAttempts: Number(raw.failedAttempts) || 0,
    lockedUntil: Number(raw.lockedUntil) || 0,
    createdAt: Number(raw.createdAt) || Date.now(),
    updatedAt: Number(raw.updatedAt) || Date.now(),
  };
}

function getGuildClaim(guildId) {
  if (!guildId) return null;
  return guildClaims.get(String(guildId)) || null;
}

function saveGuildClaim(claim) {
  if (!claim?.guildId) return null;
  const next = normalizeStoredClaim({ ...claim, updatedAt: Date.now() });
  if (!next) return null;
  guildClaims.set(String(next.guildId), next);
  saveSettingsFile();
  return next;
}

function createGuildClaimIfMissing(claim) {
  const existing = getGuildClaim(claim?.guildId);
  if (existing) return existing;
  return saveGuildClaim({
    guildId: String(claim.guildId),
    ownerId: String(claim.ownerId || ''),
    code: String(claim.code || '').toUpperCase(),
    verified: Boolean(claim.verified),
    codeDelivered: Boolean(claim.codeDelivered),
    linkId: claim.linkId || '',
    createdAt: claim.createdAt || Date.now(),
  });
}

function updateGuildClaim(guildId, patch = {}) {
  const existing = getGuildClaim(guildId);
  if (!existing) return null;
  return saveGuildClaim({ ...existing, ...patch });
}

function deleteGuildClaim(guildId) {
  if (!guildClaims.delete(String(guildId))) return false;
  saveSettingsFile();
  return true;
}

function readSettingsFile() {
  try {
    const parsed = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    const source = parsed && typeof parsed === 'object' && parsed.guilds && typeof parsed.guilds === 'object'
      ? parsed.guilds
      : parsed;
    for (const [guildId, value] of Object.entries(source || {})) {
      if (/^\d{15,22}$/.test(String(guildId)) && value && typeof value === 'object') {
        guildSettings.set(String(guildId), normalizeGuildSettings(value));
      }
    }
    const claims = parsed && typeof parsed === 'object' && parsed.claims && typeof parsed.claims === 'object'
      ? parsed.claims
      : {};
    for (const [guildId, value] of Object.entries(claims)) {
      const claim = normalizeStoredClaim({ ...value, guildId: value?.guildId || guildId });
      if (claim) guildClaims.set(String(claim.guildId), claim);
    }
  } catch (err) {
    if (err?.code !== 'ENOENT') console.warn(`[settings] could not read ${SETTINGS_FILE}: ${err.message}`);
  }
}

let settingsWriteWarned = false;
function saveSettingsFile() {
  const temporary = `${SETTINGS_FILE}.${process.pid}.tmp`;
  try {
    const payload = {
      savedAt: Date.now(),
      guilds: Object.fromEntries(guildSettings.entries()),
      claims: Object.fromEntries(guildClaims.entries()),
    };
    fs.writeFileSync(temporary, JSON.stringify(payload, null, 2), { mode: 0o600 });
    fs.renameSync(temporary, SETTINGS_FILE);
  } catch (err) {
    try { fs.rmSync(temporary, { force: true }); } catch {}
    if (!settingsWriteWarned) {
      settingsWriteWarned = true;
      console.warn(`[settings] could not write ${SETTINGS_FILE}: ${err.message}`);
    }
  }
}

// Server links contain Aternos session cookies, so they live in a separate
// owner-only file. This is what lets hosted bots recover every linked server
// after the computer or container restarts.
const LINKS_FILE = process.env.LINKS_FILE || path.join(process.cwd(), 'atercord-links.json');
let linksWriteWarned = false;

function normalizeStoredLink(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim();
  const discordId = String(raw.discordId || '').trim();
  const serverAddress = String(raw.serverAddress || '').trim();
  const sessionCookie = String(raw.sessionCookie || '').trim();
  if (!id || id.length > 120 || !/^[A-Za-z0-9._:-]+$/.test(id)) return null;
  if (!/^\d{15,22}$/.test(discordId) || !serverAddress || sessionCookie.length < 8) return null;
  const guildId = String(raw.guildId || '').trim();
  return {
    id,
    discordId,
    guildId: /^\d{15,22}$/.test(guildId) ? guildId : '',
    serverAddress,
    displayAddress: typeof raw.displayAddress === 'string' ? raw.displayAddress : '',
    serverCookie: typeof raw.serverCookie === 'string' ? raw.serverCookie.trim() : '',
    sessionCookie,
    software: typeof raw.software === 'string' ? raw.software : '',
    version: typeof raw.version === 'string' ? raw.version : '',
    port: raw.port || '',
    createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : Date.now(),
  };
}

function readLinksFile() {
  try {
    const parsed = JSON.parse(fs.readFileSync(LINKS_FILE, 'utf8'));
    const source = Array.isArray(parsed?.links) ? parsed.links : Array.isArray(parsed) ? parsed : [];
    let loaded = 0;
    for (const entry of source) {
      const link = normalizeStoredLink(entry);
      if (!link) continue;
      const duplicateId = links.get(link.id);
      if (duplicateId) userLinkIds.delete(String(duplicateId.discordId));
      links.set(link.id, link);
      if (!link.guildId) userLinkIds.set(String(link.discordId), link.id);
      loaded += 1;
    }
    if (loaded) console.log('[storage] restored ' + loaded + ' linked server' + (loaded === 1 ? '' : 's') + ' from ' + LINKS_FILE + '.');
    try { fs.chmodSync(LINKS_FILE, 0o600); } catch {}
  } catch (err) {
    if (err?.code !== 'ENOENT') console.warn('[storage] could not read ' + LINKS_FILE + ': ' + err.message);
  }
}

function saveLinksFile() {
  const temporary = LINKS_FILE + '.' + process.pid + '.tmp';
  try {
    const payload = {
      savedAt: Date.now(),
      links: [...links.values()],
    };
    fs.writeFileSync(temporary, JSON.stringify(payload, null, 2), { mode: 0o600 });
    fs.renameSync(temporary, LINKS_FILE);
  } catch (err) {
    try { fs.rmSync(temporary, { force: true }); } catch {}
    if (!linksWriteWarned) {
      linksWriteWarned = true;
      console.warn('[storage] could not write ' + LINKS_FILE + ': ' + err.message);
    }
  }
}

function getGuildSettings(guildId) {
  if (!guildId) return { ...DEFAULT_GUILD_SETTINGS };
  const key = String(guildId);
  if (!guildSettings.has(key)) guildSettings.set(key, { ...DEFAULT_GUILD_SETTINGS });
  return guildSettings.get(key);
}

function updateGuildSettings(guildId, patch) {
  const next = { ...getGuildSettings(guildId), ...patch };
  guildSettings.set(String(guildId), normalizeGuildSettings(next));
  saveSettingsFile();
  return getGuildSettings(guildId);
}

// ---------------------------------------------------------------------------
// Guild setup codes and guild-wide server binding
// ---------------------------------------------------------------------------
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODE_DIGITS = '23456789';
const CODE_ALPHABET = CODE_LETTERS + CODE_DIGITS;
const MAX_CLAIM_ATTEMPTS = 5;
const CLAIM_LOCK_MS = 5 * 60_000;

function generateSetupCode(random = crypto.randomBytes) {
  const bytes = random(16);
  const chars = [
    CODE_LETTERS[bytes[0] % CODE_LETTERS.length],
    CODE_DIGITS[bytes[1] % CODE_DIGITS.length],
    CODE_ALPHABET[bytes[2] % CODE_ALPHABET.length],
  ];
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = bytes[3 + i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function normalizeSetupCode(input) {
  const cleaned = String(input ?? '').trim().toUpperCase().replace(/[\s-]+/g, '');
  return /^[A-Z0-9]{3}$/.test(cleaned) ? cleaned : '';
}

function verifyGuildClaimCode(guildId, userId, rawCode, now = Date.now()) {
  const claim = getGuildClaim(guildId);
  if (!claim) return { ok: false, reason: 'no_claim', claim: null };
  if (!claim.ownerId || String(claim.ownerId) !== String(userId || '')) {
    return { ok: false, reason: 'not_owner', claim };
  }
  if (!claim.code) {
    const updated = updateGuildClaim(guildId, { verified: true });
    return { ok: true, reason: 'legacy', claim: updated };
  }
  if (Number(claim.lockedUntil || 0) > now) {
    return { ok: false, reason: 'locked', retryAt: claim.lockedUntil, claim };
  }
  const code = normalizeSetupCode(rawCode);
  if (!code || code !== claim.code) {
    const attempts = Number(claim.failedAttempts || 0) + 1;
    if (attempts >= MAX_CLAIM_ATTEMPTS) {
      const locked = updateGuildClaim(guildId, {
        failedAttempts: 0,
        lockedUntil: now + CLAIM_LOCK_MS,
      });
      return { ok: false, reason: 'locked', retryAt: locked.lockedUntil, claim: locked };
    }
    const updated = updateGuildClaim(guildId, { failedAttempts: attempts });
    return {
      ok: false,
      reason: 'bad_code',
      attemptsLeft: MAX_CLAIM_ATTEMPTS - attempts,
      claim: updated,
    };
  }
  const updated = updateGuildClaim(guildId, { verified: true, failedAttempts: 0, lockedUntil: 0 });
  return { ok: true, reason: 'ok', claim: updated };
}

function ensureLegacyGuildClaim(guildId, ownerId, now = Date.now()) {
  const existing = getGuildClaim(guildId);
  if (existing) return existing;
  const guildLink = linksForGuild(guildId)[0] || null;
  return createGuildClaimIfMissing({
    guildId,
    ownerId: guildLink?.discordId || ownerId,
    code: generateSetupCode(),
    verified: true,
    codeDelivered: true,
    linkId: guildLink?.id || '',
    createdAt: now,
  });
}

function migrateLegacyGuildClaims() {
  for (const link of links.values()) {
    if (!link?.guildId || getGuildClaim(link.guildId)) continue;
    createGuildClaimIfMissing({
      guildId: link.guildId,
      ownerId: link.discordId,
      code: generateSetupCode(),
      verified: true,
      codeDelivered: true,
      linkId: link.id,
    });
  }
}

function resolveGuildClaimLink(guildId) {
  const claim = getGuildClaim(guildId);
  if (!claim || !claim.verified || !claim.linkId) return null;
  const link = getLink(claim.linkId);
  if (!link) return null;
  if (String(link.discordId) !== String(claim.ownerId)) return null;
  if (String(link.guildId || '') !== String(guildId || '')) return null;
  return link;
}

// A user's own session follows them: a guild owner can keep using the same
// Aternos server in DMs, and a server they already saved carries over when
// they add the bot to a new Discord server.
function ownedVerifiedClaimLinks(ownerId) {
  return [...guildClaims.values()]
    .filter((claim) => claim.verified && String(claim.ownerId) === String(ownerId || '') && claim.linkId)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .map((claim) => resolveGuildClaimLink(claim.guildId))
    .filter(Boolean);
}

function personalLinkForOwner(ownerId) {
  const id = String(ownerId || '');
  if (!id) return null;
  const active = getActiveLink(id) || linksForUser(id).find((link) => !link.guildId);
  if (active) return active;
  const guildLink = ownedVerifiedClaimLinks(id)[0];
  return guildLink ? mirrorGuildLinkToOwnerDm(guildLink) : null;
}

function mirrorGuildLinkToOwnerDm(guildLink, { makeActive = true, onlyIfMissing = false } = {}) {
  if (!guildLink?.discordId || !guildLink?.serverAddress) return null;
  const discordId = String(guildLink.discordId);
  if (onlyIfMissing && linksForUser(discordId).some((link) => !link.guildId)) return null;
  const reusable = linksForUser(discordId).find((link) => (
    !link.guildId && canonicalAddress(link.serverAddress) === canonicalAddress(guildLink.serverAddress)
  ));
  const mirror = {
    id: reusable ? reusable.id : newLinkId(),
    discordId,
    guildId: '',
    serverAddress: guildLink.serverAddress,
    displayAddress: guildLink.displayAddress || '',
    serverCookie: guildLink.serverCookie || '',
    sessionCookie: guildLink.sessionCookie,
    software: guildLink.software || '',
    version: guildLink.version || '',
    port: guildLink.port || '',
    createdAt: reusable?.createdAt || Date.now(),
  };
  links.set(mirror.id, mirror);
  if (makeActive) userLinkIds.set(discordId, mirror.id);
  saveLinksFile();
  invalidateStatus(mirror.id);
  return mirror;
}

function mirrorGuildSessionsToOwnerDms() {
  for (const claim of [...guildClaims.values()]) {
    if (!claim.verified || !claim.linkId) continue;
    const link = resolveGuildClaimLink(claim.guildId);
    if (link) mirrorGuildLinkToOwnerDm(link, { makeActive: true, onlyIfMissing: true });
  }
}

function isBoundGuildClaimLink(linkId, guildId) {
  const claim = getGuildClaim(guildId);
  return Boolean(claim && claim.verified && String(claim.linkId) === String(linkId));
}

// Status check epochs let a guild-visible status from one member's command be
// reused by other members without triggering a second Aternos request.
const statusCheckEpochs = new Map();

function noteStatusCheck(key, epoch) {
  if (!key || !Number.isFinite(Number(epoch))) return;
  statusCheckEpochs.delete(String(key));
  statusCheckEpochs.set(String(key), Number(epoch));
  while (statusCheckEpochs.size > 4000) {
    statusCheckEpochs.delete(statusCheckEpochs.keys().next().value);
  }
}

function cachedStatusCheckEpoch(key) {
  return statusCheckEpochs.get(String(key)) || 0;
}

readSettingsFile();
readLinksFile();
migrateLegacyGuildClaims();

function serverAddressPort(link, status = {}) {
  const port = Number(status?.serverPort) || Number(status?.port) || Number(link?.port) || 0;
  if (port) return port;
  return serverEdition(link) === 'bedrock' ? 19132 : 25565;
}

function copyAddress(link, status = {}) {
  const address = displayAddress(link);
  const port = serverAddressPort(link, status);
  return port === 25565 || !address ? address : `${address}:${port}`;
}

// ---------------------------------------------------------------------------
// Status cache and status calculation
// ---------------------------------------------------------------------------
const statusCache = new Map();
const statusInflight = new Map();
const STATUS_TTL = 45_000;

function invalidateStatus(linkId) {
  if (linkId) {
    statusCache.delete(linkId);
    const link = getLink(linkId);
    if (link) link.statusEpoch = (Number(link.statusEpoch) || 0) + 1;
    return;
  }
  statusCache.clear();
  // A global invalidation also makes any request already in flight stale.
  for (const link of links.values()) link.statusEpoch = (Number(link.statusEpoch) || 0) + 1;
}

function humanStatus(state, live) {
  if (!state) return 'Unknown';
  if (state.status === 'online' && live?.online && live.reachable !== false) return 'Online';
  if (state.status === 'online' && live && live.online === false) return 'Online (not responding to ping)';
  if (state.status === 'online') return 'Online';
  if (state.status === 'starting') return 'Starting ...';
  if (state.status === 'stopping') return 'Stopping ...';
  if (state.status === 'saving') return 'Saving ...';
  if (state.status === 'restarting') return 'Restarting ...';
  if (state.status === 'loading') return 'Loading ...';
  if (state.status === 'preparing') return 'Preparing ...';
  if (state.status === 'queue') return 'In Queue';
  if (state.status === 'crashed') return 'Crashed';
  if (state.status === 'offline') return 'Offline';
  return 'Unknown';
}

async function computeStatus(link, { ping = true } = {}) {
  const initialPort = Number(link.port) || 25565;
  const creds = { sessionCookie: link.sessionCookie, serverCookie: link.serverCookie, serverAddress: link.serverAddress };
  let aternosState = null;
  let aternosError = null;
  const pingPromise = ping
    ? pingMinecraftServer(link.serverAddress, { port: initialPort, timeoutMs: 3000 }).catch((err) => ({ online: false, error: err.message, source: 'none' }))
    : null;
  try {
    const lockKey = crypto.createHash('sha256').update(String(link.sessionCookie)).digest('hex').slice(0, 20);
    aternosState = await aternos.withLock(`page:${lockKey}`, () => aternos.getState(creds));
  } catch (err) {
    aternosError = err;
  }
  let live = ping ? await pingPromise : null;
  const discoveredPort = Number(aternosState?.serverPort) || 0;
  if (ping && !(live?.online && !live?.fake)) {
    const candidates = [];
    const seen = new Set([`${String(link.serverAddress).toLowerCase()}|${initialPort}`]);
    const add = (address, port) => {
      const addr = String(address || '').trim();
      if (!addr) return;
      const key = `${addr.toLowerCase()}|${Number(port) || 25565}`;
      if (seen.has(key)) return;
      seen.add(key);
      candidates.push({ address: addr, port: Number(port) || 25565 });
    };
    if (discoveredPort && discoveredPort !== initialPort) add(link.serverAddress, discoveredPort);
    if (aternosState?.dynip) add(aternosState.dynip, discoveredPort || initialPort);
    if (aternosState?.serverIp && canonicalAddress(aternosState.serverIp) !== canonicalAddress(link.serverAddress)) add(aternosState.serverIp, discoveredPort || initialPort);
    for (const candidate of candidates) {
      const result = await pingMinecraftServer(candidate.address, { port: candidate.port, timeoutMs: 2500, httpFallback: false }).catch((err) => ({ online: false, error: err.message }));
      if (result?.online && !result.fake) { live = result; break; }
      if (result?.online && result.fake && !live?.fake) live = result;
    }
  }

  if (aternosState) {
    if (discoveredPort && String(discoveredPort) !== String(link.port || '')) link.port = String(discoveredPort);
    const nextSoftware = cleanSoftware(aternosState.software);
    if (nextSoftware) link.software = nextSoftware;
    const nextVersion = cleanVersion(aternosState.version);
    if (nextVersion) link.version = nextVersion;
    if (aternosState.name && !link.displayAddress) {
      const hint = String(aternosState.name).includes('.') ? aternosState.name : `${aternosState.name}.aternos.me`;
      const display = formatAddress(link.serverAddress, hint);
      if (display.toLowerCase() === String(link.serverAddress).toLowerCase()) link.displayAddress = display;
    }
  }

  const liveOnline = Boolean(live?.online) && !live?.fake;
  const aternosStatus = aternosState?.status || 'unknown';
  const aternosOnline = aternosStatus === 'online';
  let status = aternosStatus;

  // Aternos is authoritative. A successful Minecraft ping must never turn a
  // server that Aternos reports as offline/starting/stopping/saving into
  // "online": a stale or fallback Minecraft response can briefly succeed while
  // the server is still transitioning. A live ping is only used when Aternos
  // gave us no usable status at all.
  const liveCanConfirm = aternosStatus === 'unknown';
  let online = aternosOnline || (liveCanConfirm && liveOnline);
  if (liveCanConfirm && liveOnline) status = 'online';
  if (aternosStatus === 'crashed') status = 'crashed';
  const playersOnline = online ? Math.max(Number(live?.players?.online) || 0, Number(aternosState?.playersOnline) || 0) : 0;
  const maxPlayers = Number(live?.players?.max) || Number(aternosState?.maxPlayers) || 20;
  const list = new Set();
  if (online) {
    for (const name of live?.players?.list || []) if (name) list.add(name);
    for (const name of aternosState?.playerList || []) if (name) list.add(name);
  }

  const rawStateText = stripMinecraftFormatting(aternosState?.rawStatus);
  // Do not repeat a stale "Online" badge while Aternos already reports a
  // transition or an offline state. That was the source of /status saying
  // "Online" once and "Offline" on the next check.
  const staleOnlineText = !online && /online/i.test(rawStateText) && !/offline/i.test(rawStateText);
  const effectiveRaw = staleOnlineText ? '' : rawStateText;
  const statusFallback = online
    ? 'Online'
    : status === 'offline'
      ? 'Offline'
      : status === 'unknown'
        ? (aternosError?.code === 'INVALID_SESSION' ? 'Session expired' : 'Unknown')
        : humanStatus({ status }, live);

  const result = {
    status,
    online,
    reachable: Boolean(liveOnline),
    rawStatus: effectiveRaw || statusFallback,
    label: stripMinecraftFormatting(online ? 'Online' : humanStatus({ status }, live)),
    // Discord can only show a few thousand characters anyway. Keeping at
    // most 200 names bounds the status cache for servers with huge player lists.
    players: { online: playersOnline, max: maxPlayers, list: [...list].slice(0, 200) },
    serverPort: Number(aternosState?.serverPort) || Number(link.port) || 25565,
    serverIp: aternosState?.serverIp || link.serverAddress,
    dynip: aternosState?.dynip || '',
    software: cleanSoftware(aternosState?.software) || cleanSoftware(link.software) || '',
    version: cleanVersion(live?.version) || cleanVersion(aternosState?.version) || cleanVersion(link.version) || '',
    motd: formatMotd(live?.motd || aternosState?.motd || ''),
    countdown: aternosState?.countdown ?? null,
    queue: aternosState?.queue || null,
    queueConfirm: Boolean(aternosState?.queueConfirm),
    checkedAt: Date.now(),
    latency: live?.latency || 0,
    pingSource: live?.source || 'none',
    error: aternosError ? aternosError.message : (live?.error && !online ? live.error : ''),
    errorCode: aternosError?.code || '',
  };
  if (aternosError?.code === 'INVALID_SESSION') {
    result.status = 'invalid_session';
    result.sessionValid = false;
    return result;
  }
  result.sessionValid = true;
  return result;
}

function rememberStatus(id, value) {
  statusCache.delete(id);
  statusCache.set(id, { at: Date.now(), value });
  while (statusCache.size > STATUS_CACHE_LIMIT) {
    statusCache.delete(statusCache.keys().next().value);
  }
}

async function getLinkStatus(link, { force = false } = {}) {
  const cached = statusCache.get(link.id);
  if (cached && Date.now() - cached.at >= STATUS_TTL) statusCache.delete(link.id);
  if (!force && cached && Date.now() - cached.at < STATUS_TTL) return cached.value;
  if (statusInflight.has(link.id)) {
    if (!force) return statusInflight.get(link.id);
    // A forced check must not reuse a request that started before /start or
    // /stop. Let the old request finish, then run a genuinely fresh check.
    await statusInflight.get(link.id).catch(() => {});
    // A burst of forced checks for the same server should share the result
    // that was just produced instead of starting one request per interaction.
    const fresh = statusCache.get(link.id);
    if (fresh && Date.now() - fresh.at < 2_000) return fresh.value;
  }
  const epoch = Number(link.statusEpoch) || 0;
  const promise = computeStatus(link)
    .catch((err) => ({ status: 'unknown', online: false, reachable: false, label: 'Unknown', players: { online: 0, max: 0, list: [] }, checkedAt: Date.now(), error: err.message, errorCode: err.code || '' }))
    .then((value) => {
      // Do not let a slow request started before /start or /stop repopulate
      // the cache with the old state.
      if (value?.errorCode !== 'BUSY' && getLink(link.id) === link && (Number(link.statusEpoch) || 0) === epoch) {
        rememberStatus(link.id, value);
      }
      statusInflight.delete(link.id);
      return value;
    });
  statusInflight.set(link.id, promise);
  try { return await promise; }
  finally { if (statusInflight.get(link.id) === promise) statusInflight.delete(link.id); }
}

// ---------------------------------------------------------------------------
// Embeds
// ---------------------------------------------------------------------------
function statusColor(status) {
  if (status === 'online') return 0x10b981;
  if (['starting', 'loading', 'preparing', 'queue', 'restarting'].includes(status)) return 0xf59e0b;
  if (['stopping', 'saving'].includes(status)) return 0xf97316;
  return 0xef4444;
}

function statusLabel(status, raw) {
  if (status === 'online') return '🟢 Online';
  if (status === 'starting') return '🟡 Starting ...';
  if (status === 'loading') return '🟡 Loading ...';
  if (status === 'preparing') return '🟡 Preparing ...';
  if (status === 'queue') return '⏳ In Queue';
  if (status === 'restarting') return '🔄 Restarting ...';
  if (status === 'stopping') return '🟠 Stopping ...';
  if (status === 'saving') return '🟠 Saving ...';
  if (status === 'crashed') return '💥 Crashed';
  if (status === 'invalid_session') return '🔑 Session Expired';
  if (status === 'unknown') return '❔ Unknown';
  return `🔴 ${raw || 'Offline'}`;
}

function statusEmbed(link, status, guildId = null, showHeads = true) {
  const address = displayAddress(link);
  const editionLine = editionAddress(address, { ...link, ...status });
  const statusLine = status.online
    ? `🟢 Online${status.reachable === false ? ' · Aternos connected, game ping blocked' : ''}`
    : status.status === 'invalid_session'
      ? '🔑 The saved Aternos session expired. Run `/configure` with a fresh cookie.'
      : status.status === 'unknown'
        ? '❔ Status could not be verified right now. This is **not** a confirmed offline state.'
        : statusLabel(status.status, status.rawStatus);
  const embed = new EmbedBuilder()
    .setColor(statusColor(status.status))
    .setTitle('Server Status')
    .setDescription(`${editionLine}\n${statusLine}`)
    .addFields({ name: 'Players', value: `\`${status.players?.online || 0}/${status.players?.max || 20}\``, inline: true });
  if (status.status === 'queue') {
    const queueLine = status.queueConfirm
      ? 'Your turn · Now · **Confirm Now** ready'
      : queuePositionText(status.queue) + ' · ' + queueWaitText(status.queue);
    embed.addFields({ name: 'Queue', value: queueLine, inline: false });
  }
  const software = cleanSoftware(status.software || '');
  const version = cleanVersion(status.version || '');
  if (software || version) embed.addFields({ name: 'Software', value: `${software || 'Java'} ${version}`.trim(), inline: true });
  if (status.dynip) embed.addFields({ name: 'Direct IP', value: `\`${status.dynip}\``, inline: true });
  if (status.online && status.players?.list?.length) {
    embed.addFields({ name: `Online players (${status.players.list.length})`, value: playerLines(status.players.list, guildId, showHeads, link).join('\n').slice(0, 1000) });
  }
  if (status.motd) embed.addFields({ name: 'MOTD', value: status.motd.slice(0, 1000) });
  embed.setFooter({ text: `Checked ${new Date(status.checkedAt || Date.now()).toLocaleTimeString('en-US')}` });
  return embed.setTimestamp();
}

function queuePositionText(queue) {
  const pending = String(queue?.pending || '').trim().toLowerCase();
  if (/^(?:ready|confirm)$/.test(pending)) return 'Your turn';
  const position = Math.max(0, Number(queue?.position) || 0);
  const count = Math.max(0, Number(queue?.count) || 0);
  if (position > 0 && count > 0) return '#' + position + ' of ' + count;
  if (position > 0) return '#' + position;
  if (count > 0) return 'Next in line';
  return 'Calculating...';
}

function queueWaitText(queue) {
  const pending = String(queue?.pending || '').trim().toLowerCase();
  if (/^(?:ready|confirm)$/.test(pending)) return 'Now';
  const time = String(queue?.time || '').trim();
  if (time) return time.replace(/^ca\.\s*/i, '~').slice(0, 80);
  const minutes = Math.max(0, Number(queue?.minutes) || 0);
  return minutes > 0 ? '~' + minutes + ' min' : 'Unknown';
}

function queueStatusEmbed(link, status, settings = {}, { confirmed = false, confirmError = '' } = {}) {
  const autoConfirm = settings.autoConfirm !== false;
  const ready = Boolean(status.queueConfirm);
  const address = editionAddress(displayAddress(link), { ...link, ...status });
  const title = confirmed
    ? '✅ Queue confirmed — starting'
    : ready
      ? (autoConfirm ? '✅ Your turn — confirming...' : '🕓 Your turn — confirm now')
      : '🕓 Waiting in queue';
  const lines = [address + (confirmed ? ' is starting.' : ' is waiting for an Aternos slot.')];
  if (confirmed) {
    lines.push('The queue confirmation was accepted. The server is starting now.');
  } else if (ready && autoConfirm) {
    lines.push('Your turn arrived. The bot is clicking **Confirm Now** automatically.');
  } else if (ready) {
    lines.push('Your turn arrived. Auto confirm is off, so open Aternos and click **Confirm Now** before the queue drops you.');
  } else if (autoConfirm) {
    lines.push('The bot will click **Confirm Now** automatically when your turn arrives.');
  } else {
    lines.push('Auto confirm is off. Keep an eye on Aternos so you do not lose your place.');
  }
  const embed = new EmbedBuilder()
    .setColor(confirmed || ready ? 0x10b981 : 0xf59e0b)
    .setTitle(title)
    .setDescription(lines.join('\n\n'))
    .addFields(
      { name: 'Position', value: ready ? 'Your turn' : queuePositionText(status.queue), inline: true },
      { name: 'Estimated wait', value: ready ? 'Now' : queueWaitText(status.queue), inline: true },
      { name: 'Auto confirm', value: autoConfirm ? 'On' : 'Off', inline: true },
    );
  if (confirmError) {
    embed.addFields({ name: 'Confirm retry', value: ('Could not click **Confirm Now**: ' + confirmError).slice(0, 1000), inline: false });
  }
  return embed
    .setFooter({ text: 'Queue progress updates automatically' })
    .setTimestamp();
}

function queueConfirmationEmbed(link, status = {}, settings = {}, { confirmed = false, failed = false, manual = false, error = '' } = {}) {
  const address = editionAddress(displayAddress(link), { ...link, ...status });
  const autoConfirm = settings.autoConfirm !== false;
  const title = confirmed
    ? '✅ Queue confirmed — starting'
    : manual
      ? '🕓 Your turn — confirm now'
      : failed
        ? '⚠️ Queue confirmation failed'
        : '🕓 Confirming your queue spot...';
  const description = confirmed
    ? address + ' is starting now. The queue confirmation was accepted.'
    : manual
      ? address + ' is at the front of the queue. Auto confirm is off, so open Aternos and click **Confirm Now** before the queue drops you.'
      : failed
        ? address + ' reached the front of the queue, but Aternos did not accept the automatic confirmation.'
        : address + ' reached the front of the queue. The bot is accepting **Confirm Now** automatically.';
  const embed = new EmbedBuilder()
    .setColor(confirmed ? 0x10b981 : failed ? 0xef4444 : 0xf59e0b)
    .setTitle(title)
    .setDescription(description)
    .addFields({ name: 'Auto confirm', value: autoConfirm ? 'On' : 'Off', inline: true });
  if (error) {
    embed.addFields({ name: 'Last error', value: ('Aternos said: ' + error).slice(0, 1000), inline: false });
  }
  return embed
    .setFooter({ text: autoConfirm ? 'The bot retries Confirm Now for a short time.' : 'Open Aternos and click Confirm Now.' })
    .setTimestamp();
}

function actionMessage(link, action, { ok = false, note = '' } = {}) {
  if (!ok) return { title: 'Command failed', text: 'could not complete that request.' };
  if (note === 'already-online') return { title: 'Already online', text: 'already online.' };
  if (note === 'already-starting') return { title: 'Already starting', text: 'already starting.' };
  if (note === 'already-restarting') return { title: 'Already restarting', text: 'already restarting.' };
  if (note === 'already-stopping') return { title: 'Already stopping', text: 'already stopping.' };
  if (note === 'already-offline') return { title: 'Already offline', text: 'already offline.' };
  if (action === 'start') return { title: 'Starting', text: 'starting. Use `/status` to check.' };
  if (action === 'stop') return { title: 'Stopping', text: 'stopping. Use `/status` to check.' };
  return { title: 'Restarting', text: 'restarting. Use `/status` to check.' };
}

function actionEmoji(action) {
  if (action === 'start') return '🟢';
  if (action === 'stop') return '🔴';
  return '🔄';
}

function errorEmbed(message) {
  return new EmbedBuilder().setColor(0xef4444).setTitle('❌ Command Failed').setDescription(String(message).slice(0, 1800));
}

function friendlyError(err) {
  if (err instanceof AternosError) {
    if (err.code === 'INVALID_SESSION') return 'Your Aternos session expired. Run `/configure` again with a fresh `ATERNOS_SESSION` cookie.';
    if (err.code === 'RATE_LIMITED') return 'Aternos is rate limiting this host right now. Please try again in a minute, or use a different host/network.';
    if (err.code === 'NO_TOKEN') return 'Aternos did not provide an authorization token. Re-link your server with `/configure`.';
    return err.message;
  }
  return err?.message || 'Unexpected error.';
}

// ---------------------------------------------------------------------------
// Player skin heads
// ---------------------------------------------------------------------------
// Discord never renders images inside embed text, but it does render custom
// emoji. Uploaded faces are cached here after start-up: headEmoji(name)
// returns the `<:head_x:id>` token that sits inline before the player name.
const headEmojis = new Map();
// Guild emojis are a fallback for bots that cannot use application emojis.
// Keys are "guildId:playername" because those tokens are guild-specific.
const guildHeadEmojis = new Map();
// Application emoji names are stable, so list them once per process instead of
// fetching (and deleting old faces) on every new player's first chat.
let appHeadEmojiCatalog = null;
// New players need one uploaded emoji per skin for a square inline head in a
// normal text message. Keep a small rolling set so that support never grows
// without bound and eventually fills the application's emoji slots.
const HEAD_STORAGE_LIMIT = Math.max(8, Math.min(2000, Number(process.env.HEAD_STORAGE_LIMIT) || 167));
const appHeadEmojiObjects = new Map();
let headPruneRunning = false;

async function pruneAppHeadEmojis(client) {
  if (!client || headPruneRunning || !client?.application?.emojis) return;
  const emojis = [...appHeadEmojiObjects.values()];
  if (emojis.length <= HEAD_STORAGE_LIMIT) return;
  emojis.sort((a, b) => (Number(a.createdTimestamp) || 0) - (Number(b.createdTimestamp) || 0));
  const excess = Math.min(emojis.length - HEAD_STORAGE_LIMIT, 4);
  headPruneRunning = true;
  try {
    for (const emoji of emojis.slice(0, excess)) {
      const name = String(emoji.name || '').toLowerCase();
      try {
        await emoji.delete('Atercord rolling player-head cache');
      } catch (err) {
        if (err?.code !== 10014) console.warn('[bot] could not prune cached ' + emoji.name + ' face: ' + (err?.message || err));
      }
      appHeadEmojiObjects.delete(name);
      appHeadEmojiCatalog?.delete(name);
      for (const [key, token] of headEmojis) {
        if (token.endsWith(':' + emoji.id + '>')) headEmojis.delete(key);
      }
    }
  } finally {
    headPruneRunning = false;
  }
  if (appHeadEmojiObjects.size > HEAD_STORAGE_LIMIT) {
    const timer = setTimeout(() => { void pruneAppHeadEmojis(client); }, 2000);
    timer.unref?.();
  }
}

function cacheAppHeadEmojiCatalog(existing, client = null) {
  // A failed listing must not look like a confirmed empty catalog; otherwise
  // the bot would stop retrying and every existing face would become a
  // rejected duplicate upload.
  if (!existing?.values) return appHeadEmojiCatalog;
  appHeadEmojiCatalog = new Map();
  appHeadEmojiObjects.clear();
  for (const emoji of existing.values()) {
    if (/^hd5_/.test(emoji.name)) {
      const name = String(emoji.name).toLowerCase();
      appHeadEmojiCatalog.set(name, '<:' + emoji.name + ':' + emoji.id + '>');
      appHeadEmojiObjects.set(name, emoji);
    } else if (/^(head_|hd2_|hd3_|hd4_)/.test(emoji.name)) {
      // Remove faces from old naming schemes. This is best-effort; a failed
      // delete never blocks chat.
      emoji.delete().catch((err) => console.warn('[bot] could not remove old ' + emoji.name + ' face: ' + (err?.message || err)));
    }
  }
  void pruneAppHeadEmojis(client);
}

function guildHeadKey(guildId, name) {
  return `${guildId}:${String(name || '').toLowerCase()}`;
}

function rememberHeadEmoji(map, key, token) {
  if (!token) return;
  map.delete(key);
  map.set(key, token);
  while (map.size > HEAD_CACHE_LIMIT) map.delete(map.keys().next().value);
}

function emojiTokenName(name) {
  // Discord emoji names are 2-32 word characters, so the hash keeps them unique.
  const safe = String(name || '').toLowerCase().replace(/[^\w]/g, '_').slice(0, 16);
  return `hd5_${createHash('sha1').update(String(name).toLowerCase()).digest('hex').slice(0, 10)}_${safe}`;
}

function headEmoji(name, guildId = null) {
  const key = String(name || '').toLowerCase();
  const cached = headEmojis.get(key);
  if (cached) return cached;

  // Application emoji names are deterministic. On a fresh process the face
  // already exists on Discord even though the in-memory map is empty, so look
  // it up in the startup catalog instead of downloading and trying to create a
  // duplicate emoji (which Discord rejects, leaving the chat on 👤).
  const tokenName = emojiTokenName(key);
  const appToken = appHeadEmojiCatalog?.get(tokenName);
  if (appToken) {
    rememberHeadEmoji(headEmojis, key, appToken);
    return appToken;
  }

  if (!guildId) return '';
  const guildToken = guildHeadEmojis.get(guildHeadKey(guildId, key));
  if (guildToken) return guildToken;

  // The same applies to the guild fallback after a restart: the emoji is still
  // in the guild cache, but the process-local key map was lost.
  const guild = activeClient?.guilds?.cache?.get(String(guildId));
  const emoji = guild?.emojis?.cache?.find((candidate) => candidate.name === tokenName);
  if (emoji) {
    const token = '<:' + emoji.name + ':' + emoji.id + '>';
    rememberHeadEmoji(guildHeadEmojis, guildHeadKey(guildId, key), token);
    return token;
  }
  return '';
}

// Uploads (or reuses) one application emoji per skin and returns their ids.
// The global emoji slot limit means this work is naturally serialized. Keep a
// small bounded queue so a traffic spike cannot leave thousands of upload
// promises (and their player-name arrays) waiting in memory. Commands beyond
// the limit use the neutral head icon instead of holding up the reply.
const HEAD_QUEUE_LIMIT = Math.max(1, Math.min(128, Number(process.env.HEAD_QUEUE_LIMIT) || 24));
let headEmojiQueue = Promise.resolve();
let headEmojiQueueDepth = 0;
let guildHeadPermissionWarned = false;

async function syncHeadEmojis(client, names, token = '', guild = null) {
  if (headEmojiQueueDepth >= HEAD_QUEUE_LIMIT) return { created: 0, skipped: true };
  headEmojiQueueDepth += 1;
  try {
    if (token) client.rest.setToken(token);
    const run = headEmojiQueue.then(() => syncHeadEmojisInner(client, names, guild));
    headEmojiQueue = run.catch(() => {});
    return await run;
  } finally {
    headEmojiQueueDepth = Math.max(0, headEmojiQueueDepth - 1);
  }
}

// One upload per skin even when several chat lines arrive while the first
// upload is still running. This keeps the first message quick and avoids
// duplicate emoji uploads during a burst.
const headFetches = new Map();
function ensureHeadEmoji(name, guildId, guild, client = activeClient, uploader = syncHeadEmojis) {
  const remaining = cleanPlayerName(name);
  if (!remaining || !client) return Promise.resolve('');
  const cached = headEmoji(remaining, guildId);
  if (cached) return Promise.resolve(cached);
  const key = String(guildId || '') + ':' + remaining.toLowerCase();
  const running = headFetches.get(key);
  if (running) return running;
  const task = uploader(client, [remaining], client.token, guild)
    .then(() => headEmoji(remaining, guildId) || '')
    .catch(() => '')
    .finally(() => headFetches.delete(key));
  headFetches.set(key, task);
  return task;
}

async function syncHeadEmojisInner(client, names, guild = null) {
  const unique = [...new Set(names.map((n) => cleanPlayerName(n)).filter(Boolean))].slice(0, 10);
  if (!unique.length) return { created: 0 };
  const missing = unique.filter((name) => !headEmoji(name, guild?.id));
  if (!missing.length) return { created: 0 };
  const app = client?.application;
  if (!appHeadEmojiCatalog && app?.emojis) {
    const existing = await app.emojis.fetch().catch((err) => {
      console.warn(`[bot] could not read application emojis: ${err?.code || err?.message}`);
      return null;
    });
    cacheAppHeadEmojiCatalog(existing, client);
  }

  const byToken = appHeadEmojiCatalog || new Map();
  for (const name of [...missing]) {
    const token = byToken.get(emojiTokenName(name));
    if (token) {
      rememberHeadEmoji(headEmojis, name.toLowerCase(), token);
      missing.splice(missing.indexOf(name), 1);
    }
  }
  if (!missing.length) return { created: 0 };
  const images = await Promise.all(missing.map((name) => downloadHead(name)));
  const usable = missing.filter((_, i) => images[i]);
  if (!usable.length) {
    console.warn(`[bot] could not download ${missing.length} player skin face(s)`);
    return { created: 0 };
  }
  let created = 0;
  // discord.js creates one application emoji per call, so upload sequentially
  // and let its REST handler deal with rate limits. Pass the PNG buffer
  // directly, matching the edition emoji upload path.
  for (const name of usable) {
    if (!app?.emojis?.create) break;
    try {
      const emoji = await app.emojis.create({
        attachment: images[missing.indexOf(name)],
        name: emojiTokenName(name),
      });
      if (!emoji) continue;
      const token = `<:${emoji.name}:${emoji.id}>`;
      rememberHeadEmoji(headEmojis, name.toLowerCase(), token);
      appHeadEmojiCatalog?.set(String(emoji.name).toLowerCase(), token);
      appHeadEmojiObjects.set(String(emoji.name).toLowerCase(), emoji);
      created += 1;
    } catch (err) {
      // The face may already exist from an earlier run even though the startup
      // catalog was unavailable. Refresh once before falling back to a guild
      // emoji so a transient listing failure cannot cause duplicate uploads.
      let recovered = false;
      if (app?.emojis?.fetch) {
        const existing = await app.emojis.fetch().catch(() => null);
        if (existing) {
          cacheAppHeadEmojiCatalog(existing, client);
          const token = appHeadEmojiCatalog?.get(emojiTokenName(name));
          if (token) {
            rememberHeadEmoji(headEmojis, name.toLowerCase(), token);
            recovered = true;
          }
        }
      }
      if (!recovered) console.warn(`[bot] could not upload ${name} face:`, err?.message || err);
    }
  }
  // Some applications cannot create application emojis (the endpoint is
  // unavailable or the app is not eligible). A guild emoji still gives the
  // face a visible, inline image in the server where the command was used.
  if (guild?.emojis?.create) {
    for (const name of usable) {
      if (headEmoji(name, guild.id)) continue;
      const tokenName = emojiTokenName(name);
      let emoji = guild.emojis.cache?.find?.((e) => e.name === tokenName) || null;
      if (!emoji) {
        try {
          emoji = await guild.emojis.create({
            attachment: images[missing.indexOf(name)],
            name: tokenName,
            reason: 'Player skin head for /players',
          });
        } catch (err) {
          if (err?.code === 50013) {
            if (!guildHeadPermissionWarned) {
              guildHeadPermissionWarned = true;
              console.warn('[bot] player heads need the Manage Expressions permission in this server. Re-invite the bot with the new invite link, or let application emojis handle the faces.');
            }
          } else if (err?.code !== 30008) {
            console.warn(`[bot] could not upload guild head for ${name}:`, err?.message || err);
          }
        }
      }
      if (emoji) {
        rememberHeadEmoji(guildHeadEmojis, guildHeadKey(guild.id, name), `<:${emoji.name}:${emoji.id}>`);
        created += 1;
      }
    }
  }
  if (created) {
    console.log(`[bot] uploaded ${created} player face emoji`);
    void pruneAppHeadEmojis(client);
  }
  return { created };
}

// Discord uploads keep the image's corners, so round the 32x32 face into a
// rounded square with a one-pixel antialiased edge before handing it to Discord.
export function roundPng(buffer) {
  try {
    const png = decodePng(buffer);
    if (!png || png.width !== png.height || png.width < 8) return null;
    const { width, height, rgba } = png;
    const half = width / 2;
    const radius = width * 0.21;
    const inner = half - radius;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const dx = Math.abs(x + 0.5 - half) - inner;
        const dy = Math.abs(y + 0.5 - half) - inner;
        const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
        const coverage = Math.max(0, Math.min(1, 0.5 - outside));
        const alpha = (y * width + x) * 4 + 3;
        rgba[alpha] = Math.round(rgba[alpha] * coverage);
      }
    }
    return encodePng(width, height, rgba);
  } catch {
    return null;
  }
}

export function decodePng(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 57) return null;
  if (buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return null;
  let offset = 8;
  let header = null;
  const parts = [];
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;
    if (type === 'IHDR') {
      header = { width: data.readUInt32BE(0), height: data.readUInt32BE(4), depth: data[8], color: data[9], interlace: data[12] };
    } else if (type === 'IDAT') {
      parts.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }
  if (!header || header.depth !== 8 || header.interlace !== 0 || ![2, 6].includes(header.color)) return null;
  const bpp = header.color === 6 ? 4 : 3;
  const stride = header.width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(parts));
  if (raw.length < header.height * (stride + 1)) return null;
  const out = Buffer.alloc(header.width * header.height * 4);
  const previous = Buffer.alloc(stride);
  for (let y = 0; y < header.height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const source = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const row = Buffer.alloc(stride);
    for (let i = 0; i < stride; i += 1) {
      const left = i >= bpp ? row[i - bpp] : 0;
      const up = previous[i];
      const upLeft = i >= bpp ? previous[i - bpp] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = (left + up) >> 1;
      else if (filter === 4) predictor = paeth(left, up, upLeft);
      row[i] = (source[i] + predictor) & 255;
    }
    for (let x = 0; x < header.width; x += 1) {
      const target = (y * header.width + x) * 4;
      out[target] = row[x * bpp];
      out[target + 1] = row[x * bpp + 1];
      out[target + 2] = row[x * bpp + 2];
      out[target + 3] = bpp === 4 ? row[x * bpp + 3] : 255;
    }
    row.copy(previous);
  }
  return { width: header.width, height: header.height, rgba: out };
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), pngChunk('IHDR', header), pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })), pngChunk('IEND', Buffer.alloc(0))]);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let i = 0; i < 8; i += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const name = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])), 0);
  return Buffer.concat([length, name, data, crc]);
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

async function downloadHead(name) {
  const encoded = encodeURIComponent(name);
  const sources = [
    `https://mc-heads.net/avatar/${encoded}/64`,
    `https://minotar.net/helm/${encoded}/64.png`,
    `https://visage.surgeplay.com/head/64/${encoded}`,
  ];
  // Ask the skin hosts in parallel and use the first good image. Sequential
  // fallbacks could make a new player's first chat wait several seconds.
  const attempts = sources.map(async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3_500);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error('head HTTP ' + res.status);
      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length <= 100) throw new Error('empty head');
      // Discord needs a square PNG for an emoji. The old /head source returned
      // a 38x41 render, so only accept sources that decode to a square image.
      const rounded = roundPng(buffer);
      if (!rounded) throw new Error('head is not a square PNG');
      return rounded;
    } finally {
      clearTimeout(timer);
    }
  });
  try {
    return await Promise.any(attempts);
  } catch {
    return null;
  }
}


// ---------------------------------------------------------------------------
// /settings panel
// ---------------------------------------------------------------------------
function canManageGuild(interaction) {
  const permissions = interaction?.memberPermissions;
  return Boolean(permissions?.has?.(PermissionFlagsBits.ManageGuild)
    || permissions?.has?.(PermissionFlagsBits.Administrator));
}

function interactionGuildName(guildId) {
  const guild = activeClient?.guilds?.cache?.get?.(String(guildId));
  return guild?.name || 'this server';
}

function guildBotName(guildId) {
  const guild = activeClient?.guilds?.cache?.get?.(String(guildId));
  return guild?.members?.me?.displayName
    || activeClient?.user?.displayName
    || activeClient?.user?.username
    || 'Atercord';
}

// Settings are shared by every link in a guild. Live chat works for Java
// servers only, so it stays visible while at least one server linked in this
// guild is Java (or before anyone has linked a server here).
function guildLinks(guildId) {
  const bound = resolveGuildClaimLink(guildId);
  return bound ? [bound] : [];
}

function guildLiveChatAvailable(guildId) {
  const linked = guildLinks(guildId);
  if (!linked.length) return true;
  return linked.some((link) => !isBedrockLink(link));
}

function settingsEmbed(guildId) {
  const settings = getGuildSettings(guildId);
  const botName = guildBotName(guildId);
  const channel = settings.liveChatChannelId ? '<#' + settings.liveChatChannelId + '>' : 'Not set';
  const heads = settings.playerHeads ? 'On' : 'Off';
  const achievements = settings.chatAchievements ? 'On' : 'Off';
  const deaths = settings.chatDeaths ? 'On' : 'Off';
  const joins = settings.chatJoins ? 'On' : 'Off';
  const auto = settings.autoStatus ? 'On' : 'Off';
  const confirm = settings.autoConfirm ? 'On' : 'Off';
  const liveChatAvailable = guildLiveChatAvailable(guildId);
  const liveChatField = liveChatAvailable
    ? { name: '💬 Live chats', value: channel + '\nPlayer chat, achievements (' + achievements + '), deaths (' + deaths + '), and joins/leaves (' + joins + ') from the Aternos console.', inline: false }
    : { name: '💬 Live chats', value: 'Not available for Bedrock servers.\nBedrock console output does not expose player chat.', inline: false };
  return new EmbedBuilder()
    .setColor(0x6366f1)
    .setTitle(botName + ' Settings')
    .setDescription('Configure how ' + botName + ' posts in **' + interactionGuildName(guildId) + '**.')
    .addFields(
      liveChatField,
      { name: '🧑 Player heads', value: heads + '\nTurns the chat head icon on or off next to player names.', inline: false },
      { name: '🔔 Auto status', value: auto + '\nNotifies the user who runs `/start` or `/restart` when the server comes online.', inline: false },
      { name: '✅ Queue confirm', value: confirm + '\nAccepts the Aternos **Confirm Now** prompt automatically so the queue reservation does not expire.', inline: false },
    )
    .setFooter({ text: 'Only the bot adder can change these · Saved across restarts' })
    .setTimestamp();
}

function settingsComponents(guildId) {
  const settings = getGuildSettings(guildId);
  const buttons = [];
  if (guildLiveChatAvailable(guildId)) {
    buttons.push(new ButtonBuilder()
      .setCustomId('settings:live')
      .setLabel('Live chats')
      .setEmoji('💬')
      .setStyle(settings.liveChatChannelId ? ButtonStyle.Success : ButtonStyle.Secondary));
  }
  buttons.push(
    new ButtonBuilder()
      .setCustomId('settings:heads')
      .setLabel('Player heads')
      .setEmoji('🧑')
      .setStyle(settings.playerHeads ? ButtonStyle.Success : ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('settings:auto')
      .setLabel('Auto status')
      .setEmoji('🔔')
      .setStyle(settings.autoStatus ? ButtonStyle.Success : ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('settings:autoconfirm')
      .setLabel('Queue confirm')
      .setEmoji('✅')
      .setStyle(settings.autoConfirm ? ButtonStyle.Success : ButtonStyle.Secondary),
  );
  return [new ActionRowBuilder().addComponents(...buttons)];
}

function settingsChannelPanel(guildId) {
  const settings = getGuildSettings(guildId);
  const select = new ChannelSelectMenuBuilder()
    .setCustomId('settings:livechannel')
    .setPlaceholder('Choose the channel for live chats and server alerts')
    .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
    .setMinValues(1)
    .setMaxValues(1);
  const selected = settings.liveChatChannelId
    ? activeClient?.channels?.cache?.get(settings.liveChatChannelId)
    : null;
  if (selected && String(selected.guildId) === String(guildId)
    && [ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(selected.type)) {
    select.setDefaultChannels([selected.id]);
  }
  const eventToggles = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('settings:achievements')
      .setLabel('Achievements')
      .setEmoji('🏆')
      .setStyle(settings.chatAchievements ? ButtonStyle.Success : ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('settings:deaths')
      .setLabel('Deaths')
      .setEmoji('💀')
      .setStyle(settings.chatDeaths ? ButtonStyle.Success : ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('settings:joins')
      .setLabel('Joins/Leaves')
      .setEmoji('🟡')
      .setStyle(settings.chatJoins ? ButtonStyle.Success : ButtonStyle.Secondary),
  );
  const actions = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('settings:liveoff')
      .setLabel('Disable live chat')
      .setEmoji('🔕')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId('settings:back')
      .setLabel('Back')
      .setEmoji('↩️')
      .setStyle(ButtonStyle.Secondary),
  );
  const channel = settings.liveChatChannelId ? '<#' + settings.liveChatChannelId + '>' : 'Not set';
  return {
    embeds: [new EmbedBuilder()
      .setColor(0x6366f1)
      .setTitle('💬 Live Chat & Alerts')
      .setDescription(
        'Channel: ' + channel + '\n'
        + 'Player chat is always posted. Achievements are **' + (settings.chatAchievements ? 'on' : 'off') + '** '
        + 'and deaths are **' + (settings.chatDeaths ? 'on' : 'off') + '**. Joins/leaves are **' + (settings.chatJoins ? 'on' : 'off') + '**. Achievements use a compact green/purple embed, deaths use a red embed, and joins/leaves use a yellow embed. All show the square player head when **Player heads** is on.',
      )],
    components: [
      new ActionRowBuilder().addComponents(select),
      eventToggles,
      actions,
    ],
  };
}

function setupDmEmbed(guildName, ownerId, code) {
  const guildLabel = guildName || 'your Discord server';
  return new EmbedBuilder()
    .setColor(0x6366f1)
    .setTitle('Your Atercord setup code')
    .setDescription(
      `Hey <@${ownerId}>, here's your code for **${guildLabel}**:\n\n`
      + `# ${code}\n\n`
      + `Run \`/configure session:<cookie> code:${code}\` in **${guildLabel}** to link the shared Aternos server.\n\n`
      + `Only you can change the server and settings. Everyone else can use \`/start\`, \`/stop\`, \`/status\` and \`/players\`.\n\n`
      + `Keep this code safe. Lost it? Remove me and add me again.`,
    )
    .setFooter({ text: 'Only you can see this.' });
}

function setupCarriedDmEmbed(guildName, ownerId) {
  const guildLabel = guildName || 'your Discord server';
  return new EmbedBuilder()
    .setColor(0x10b981)
    .setTitle('Server set up from your saved session')
    .setDescription(
      `Hey <@${ownerId}>, I used your saved Aternos session for **${guildLabel}**.\n\n`
      + `Everyone there can use \`/start\`, \`/stop\`, \`/status\` and \`/players\`.\n\n`
      + `You can also use me in DMs with the same session. Change the server or settings in **${guildLabel}** with \`/configure\` or \`/settings\`.`,
    )
    .setFooter({ text: 'Only you can change that server and its settings.' });
}

// Aternos exposes its console over a small WebSocket protocol:
//   wss://aternos.org/hermes/
//   {"stream":"console","type":"start"}
//   {"stream":"console","type":"line","data":"<Player> hello"}
// The stream is deliberately filtered to player chat only. Joins, leaves,
// commands, and server log noise never reach Discord.
// ---------------------------------------------------------------------------
// Aternos live console
// ---------------------------------------------------------------------------
const CONSOLE_URL = 'wss://aternos.org/hermes/';
const CONSOLE_RETRY_BASE_MS = 5_000;
const CONSOLE_RETRY_MAX_MS = 60_000;
// When Aternos keeps accepting and then immediately resetting the socket the
// bot is probably rate-limited or blocked. Back off to five minutes instead of
// cycling every sixty seconds and filling the log.
const CONSOLE_RETRY_SLOW_MS = 300_000;
// Live chat must survive a bot restart while the Aternos server is offline.
// The old eight-retry cap gave up after roughly five minutes and stayed dead
// until someone toggled Live chats off and on again.
const CONSOLE_MAX_RETRIES = Infinity;
const CONSOLE_KEEPALIVE_MS = 49_000;
// A socket that stayed up at least this long counts as healthy. Only then does
// a drop reset the reconnect backoff; otherwise a flapping connection keeps
// climbing instead of reconnecting every five seconds forever.
const CONSOLE_STABLE_MS = 20_000;
// A rejected handshake (401/403) or a policy close almost never fixes itself by
// retrying a minute later. Pause that server for a while and log it once.
const CONSOLE_BLOCK_COOLDOWN_MS = 30 * 60_000;
// Hard ceiling on simultaneous Aternos console sockets. One process should
// never come close; the cap only exists so a bug cannot fork Aternos to death.
const CONSOLE_MAX_STREAMS = Math.max(1, Math.min(200, Number(process.env.CONSOLE_MAX_STREAMS) || 50));
// Aternos only exposes the Minecraft console while the server is actually
// running. Requesting it while the server is offline makes Hermes answer with
// a disconnected packet; retrying immediately caused the endless
// disconnected/reconnect loop in the logs.
const CONSOLE_ACTIVE_STATUSES = new Set(['online', 'starting', 'loading']);
const CONSOLE_DISCONNECT_RETRY_MS = 15_000;
const consoleStreams = new Map();
// Several guilds can link the same Aternos account and server. Hermes allows
// only one console stream per server, so they all share one socket. This map is
// keyed by account+server and points at the state that owns the socket.
const consoleStreamKeys = new Map();
// Temporary block after a rejected handshake, keyed by account+server.
const consoleCooldowns = new Map();
let activeClient = null;

function consoleStreamKey(link) {
  const server = canonicalAddress(link?.serverAddress) || String(link?.serverCookie || '').trim();
  if (!server) return '';
  const session = String(link?.sessionCookie || '');
  const account = session
    ? crypto.createHash('sha256').update(session).digest('hex').slice(0, 20)
    : 'no-session';
  return account + ':' + server;
}

function findConsoleState(link) {
  const key = consoleStreamKey(link);
  if (key) {
    const shared = consoleStreamKeys.get(key);
    if (shared && !shared.closed) return shared;
  }
  return consoleStreams.get(String(link?.id || '')) || null;
}

// Chat is delivered to every linked guild that shares this Aternos server, not
// just the guild that happened to open the socket.
function consoleSubscribers(link) {
  const key = consoleStreamKey(link);
  const result = [];
  for (const candidate of links.values()) {
    if (key && consoleStreamKey(candidate) !== key) continue;
    if (!shouldStreamLiveChat(candidate)) continue;
    result.push(candidate);
  }
  return result;
}

function hasConsoleSubscribers(link) {
  return consoleSubscribers(link).length > 0;
}

// Console state changes are useful but some of them arrive in bursts. Keep the
// first line, suppress identical repeats for a while, and remember how many
// were hidden so a real outage is still visible later.
const consoleLogAt = new Map();
function consoleLogLimited(key, level, message, intervalMs = 300_000) {
  const now = Date.now();
  if (now - Number(consoleLogAt.get(key) || 0) < intervalMs) return;
  consoleLogAt.set(key, now);
  while (consoleLogAt.size > 200) consoleLogAt.delete(consoleLogAt.keys().next().value);
  if (level === 'warn') console.warn(message);
  else console.log(message);
}

function noteConsoleReady(link) {
  const key = consoleStreamKey(link) || String(link?.id || '');
  consoleLogLimited('ready:' + key, 'log', '[console] live chat connected for ' + displayAddress(link) + '.', 600_000);
}

function isConsoleStatusActive(status) {
  return CONSOLE_ACTIVE_STATUSES.has(String(status || ''));
}

function shouldStreamLiveChat(link) {
  if (!link?.guildId || !link?.id || !activeClient) return false;
  if (!isBoundGuildClaimLink(link.id, link.guildId)) return false;
  return Boolean(getGuildSettings(link.guildId).liveChatChannelId);
}

// ---------------------------------------------------------------------------
// Live chat replay guard
// ---------------------------------------------------------------------------
// Aternos replays the recent console buffer whenever a console stream starts.
// Without a guard, restarting the bot reposts chat that was already sent (and
// may have been deleted from Discord). Keep a tiny per-channel fingerprint of
// the last forwarded lines so a restart can skip exactly the replayed prefix,
// then return to normal live forwarding. No chat text is written to disk.
const CHAT_HISTORY_FILE = process.env.CHAT_HISTORY_FILE || path.join(process.cwd(), 'atercord-chat-history.json');
const CHAT_HISTORY_LIMIT = 40;
const CHAT_REPLAY_ANCHOR_LINES = 12;
const CHAT_REPLAY_MAX_MS = 4_000;
let chatHistoryWriteTimer = null;
let chatHistoryWriteWarned = false;
let chatHistoryDirty = false;

function chatHistoryKey(link, channelId) {
  const server = canonicalAddress(link?.serverAddress) || String(link?.id || '');
  const guild = String(link?.guildId || '');
  const channel = String(channelId || '');
  if (!server || !channel) return '';
  return guild + ':' + server + ':' + channel;
}

function chatLineHash(chat) {
  return createHash('sha1')
    .update(String(chat?.player || '') + '\u0000' + String(chat?.message || ''))
    .digest('hex')
    .slice(0, 24);
}

function readChatHistoryFile() {
  try {
    const parsed = JSON.parse(fs.readFileSync(CHAT_HISTORY_FILE, 'utf8'));
    const source = parsed?.channels && typeof parsed.channels === 'object' ? parsed.channels : {};
    const result = new Map();
    for (const [key, value] of Object.entries(source)) {
      if (typeof key !== 'string' || !Array.isArray(value)) continue;
      const hashes = value.filter((hash) => typeof hash === 'string' && /^[a-f0-9]{16,64}$/.test(hash)).slice(-CHAT_HISTORY_LIMIT);
      if (hashes.length) result.set(key, hashes);
    }
    return result;
  } catch (err) {
    if (err?.code !== 'ENOENT') console.warn('[console] could not read ' + CHAT_HISTORY_FILE + ': ' + err.message);
    return new Map();
  }
}

const chatHistory = readChatHistoryFile();

function saveChatHistoryFile() {
  if (!chatHistoryDirty) return;
  if (chatHistoryWriteTimer) {
    clearTimeout(chatHistoryWriteTimer);
    chatHistoryWriteTimer = null;
  }
  const temporary = CHAT_HISTORY_FILE + '.' + process.pid + '.tmp';
  try {
    const payload = { savedAt: Date.now(), channels: Object.fromEntries(chatHistory) };
    fs.writeFileSync(temporary, JSON.stringify(payload), { mode: 0o600 });
    fs.renameSync(temporary, CHAT_HISTORY_FILE);
    chatHistoryDirty = false;
  } catch (err) {
    try { fs.rmSync(temporary, { force: true }); } catch {}
    if (!chatHistoryWriteWarned) {
      chatHistoryWriteWarned = true;
      console.warn('[console] could not write ' + CHAT_HISTORY_FILE + ': ' + err.message);
    }
  }
}

function scheduleChatHistorySave() {
  chatHistoryDirty = true;
  if (chatHistoryWriteTimer) return;
  chatHistoryWriteTimer = setTimeout(saveChatHistoryFile, 750);
  chatHistoryWriteTimer.unref?.();
}

process.once('exit', saveChatHistoryFile);

function recentChatHashes(link, channelId) {
  const key = chatHistoryKey(link, channelId);
  return key ? (chatHistory.get(key) || []).slice() : [];
}

function rememberSentChats(link, channelId, chats) {
  const key = chatHistoryKey(link, channelId);
  if (!key || !chats?.length) return;
  const hashes = chatHistory.get(key) || [];
  for (const chat of chats) hashes.push(chatLineHash(chat));
  chatHistory.set(key, hashes.slice(-CHAT_HISTORY_LIMIT));
  while (chatHistory.size > 100) chatHistory.delete(chatHistory.keys().next().value);
  scheduleChatHistorySave();
}

function stopConsoleReplayGate(state) {
  if (!state) return;
  if (state.replayTimer) clearTimeout(state.replayTimer);
  state.replayTimer = null;
  state.replayGate = null;
}

function beginConsoleReplayGate(state) {
  if (!state || state.closed || state.replayGate) return;
  const channelId = getGuildSettings(state.link.guildId).liveChatChannelId;
  const stored = recentChatHashes(state.link, channelId);
  // A short anchor could match an ordinary repeated line. With fewer than three
  // saved lines there is nothing reliable to match, so use the time window.
  const anchor = stored.length >= 3 ? stored.slice(-CHAT_REPLAY_ANCHOR_LINES) : [];
  state.replayGate = { anchor, seen: [] };
  state.replayTimer = setTimeout(() => {
    state.replayTimer = null;
    // The backlog has had its chance. Drop the buffered history and switch to
    // live forwarding instead of leaving live chat stuck forever.
    state.replayGate = null;
  }, CHAT_REPLAY_MAX_MS);
  state.replayTimer.unref?.();
}

function acceptConsoleChat(state, chat) {
  const gate = state?.replayGate;
  if (!gate) return true;
  const hash = chatLineHash(chat);
  gate.seen.push(hash);
  if (gate.seen.length > 400) gate.seen.splice(0, gate.seen.length - 400);
  const anchor = gate.anchor || [];
  if (anchor.length && gate.seen.length >= anchor.length) {
    const tail = gate.seen.slice(-anchor.length);
    if (tail.every((value, index) => value === anchor[index])) {
      // Everything up to and including the last line the bot sent is history.
      // The next packet is live chat, so do not forward this one.
      stopConsoleReplayGate(state);
      return false;
    }
  }
  return false;
}

function startConsoleKeepalive(state) {
  if (!state || state.closed || state.keepaliveTimer) return;
  state.keepaliveTimer = setInterval(() => {
    if (state.closed || state.ws?.readyState !== 1) return;
    try {
      // Aternos uses a text heartbeat, not a WebSocket control ping. Without
      // it the console socket is closed after roughly a minute of idling.
      state.ws.send(JSON.stringify({ type: '\u2764' }));
    } catch {}
  }, CONSOLE_KEEPALIVE_MS);
  state.keepaliveTimer.unref?.();
}

function beginConsoleStream(state, resend = false) {
  if (!state || state.closed) return;
  if (state.started && !resend) return;
  if (state.ws?.readyState !== 1) return;
  // Hermes expects its ready packet before a stream request. If the server
  // status arrives first, remember the request and send it from the ready
  // handler instead of closing the socket with an early start.
  if (!state.gatewayReady) {
    state.pendingStreamStart = true;
    return;
  }
  // Status packets can arrive back to back. Sending "start" for every one of
  // them stacks console subscriptions on the same socket, which is one of the
  // ways a working Hermes connection gets reset. One request every five
  // seconds is plenty.
  const now = Date.now();
  if (resend && now - Number(state.lastStartAt || 0) < 5_000) return;
  state.lastStartAt = now;
  state.started = true;
  try {
    state.ws.send(JSON.stringify({ stream: 'console', type: 'start' }));
  } catch (err) {
    consoleLogLimited('startfail:' + (consoleStreamKey(state.link) || state.link.id), 'warn', '[console] could not start stream for ' + displayAddress(state.link) + ': ' + err.message, 300_000);
    try { state.ws.close(); } catch {}
  }
}

// Treat any real console output as proof that the stream is alive. Aternos
// does not always send the "connected"/"started" packets, and without this the
// watchdog used to think a working console was dead and cycle the socket.
function markConsoleReady(state, { gate = false } = {}) {
  if (!state || state.closed || state.streamReady) return;
  state.streamReady = true;
  state.pendingStreamStart = false;
  // Keep the reconnect attempt for now. handleConsoleClose only resets it after
  // the socket has proved stable; otherwise a server that drops every few
  // seconds would keep starting over at the five-second delay.
  state.readyAt = Date.now();
  state.reloads = 0;
  if (state.startTimer) clearTimeout(state.startTimer);
  state.startTimer = null;
  clearConsoleStreamRetry(state);
  if (gate) beginConsoleReplayGate(state);
  noteConsoleReady(state.link);
  // The console becoming ready is an early signal that the server may be
  // online. Check the auto-status job now instead of waiting for its next poll.
  nudgeStartNotification(state.link?.id);
}

function clearConsoleStreamRetry(state) {
  if (!state?.streamRetryTimer) return;
  clearTimeout(state.streamRetryTimer);
  state.streamRetryTimer = null;
}

function scheduleConsoleStreamRetry(state, delay = CONSOLE_DISCONNECT_RETRY_MS) {
  if (!state || state.closed || state.streamReady || state.streamRetryTimer) return;
  state.streamRetryTimer = setTimeout(() => {
    state.streamRetryTimer = null;
    if (state.closed || state.streamReady || state.ws?.readyState !== 1) return;
    // While the server is stopped, asking for its console only makes Hermes
    // send another disconnected packet. The status stream will wake us when
    // the server starts again.
    if (state.statusKnown && !isConsoleStatusActive(state.serverStatus)) return;
    beginConsoleStream(state, true);
  }, delay);
  state.streamRetryTimer.unref?.();
}

function parsePlayerChat(line) {
  const text = stripMinecraftFormatting(String(line ?? ''))
    .replace(/\u001b\[[0-9;]*m/g, '')
    .replace(/\r/g, '')
    .trim();
  if (!text) return null;
  // Java names are one word. Bedrock names may contain spaces, so the
  // pattern accepts them too and rejects the console's own pseudo-names.
  const match = text.match(/<\s*([^<>]{1,32})\s*>\s*([\s\S]*)$/);
  if (!match) return null;
  const player = cleanPlayerName(match[1]);
  let message = String(match[2] || '').trim();
  if (!player || /^(server|console)$/i.test(player) || !message || message.startsWith('/')) return null;
  message = message.replace(/\s+$/, '').slice(0, 1200);
  return message ? { player, message } : null;
}

function parsePlayerJoin(line) {
  const text = stripMinecraftFormatting(String(line ?? ''))
    .replace(/\u001b\[[0-9;]*m/g, '')
    .trim();
  if (!text) return '';
  const match = text.match(/([A-Za-z0-9_]{1,16})(?:\[[^\]]*\])?\s+(?:joined the game|logged in with entity id)\b/i);
  return match ? cleanPlayerName(match[1]) : '';
}

// Console lines also carry achievements, deaths, and join/leave messages.
// Each kind has its own toggle. Achievements use a compact color-coded embed,
// deaths use a red embed, and joins/leaves use a yellow embed.
const ADVANCEMENT_PATTERN = /([A-Za-z0-9_]{1,16})(?:\[[^\]]*\])?\s+has\s+(made the advancement|completed the challenge|reached the goal)\s+\[([^\]\r\n]{1,120})\]/i;
const JOIN_LEAVE_PATTERN = /^([A-Za-z0-9_]{1,16})(?:\[[^\]]*\])?\s+(joined the game|left the game)\b/i;
const DEATH_PATTERN = /^(?:was slain\b|was shot\b|was blown up\b|was killed\b|was fireballed\b|was pummeled\b|was impaled\b|was skewered\b|was struck by lightning\b|was struck down\b|was squashed\b|was pricked\b|was stung\b|was bitten\b|was doomed\b|was smashed\b|was poked\b|was obliterated\b|was frozen\b|was burnt\b|was burned\b|was roasted\b|was mauled\b|was torn apart\b|was crushed\b|was dissolved\b|was incinerated\b|was devoured\b|drowned\b|blew up\b|fell\b|hit the ground too hard\b|experienced kinetic energy\b|tried to swim in lava\b|discovered the floor was lava\b|burned to death\b|went up in flames\b|starved to death\b|suffocated in a wall\b|withered away\b|froze to death\b|died\b|didn't want to live\b|left the confines\b|went off with a bang\b)/i;

function consoleLineText(line) {
  return stripMinecraftFormatting(String(line ?? ''))
    .replace(/\u001b\[[0-9;]*m/g, '')
    .replace(/\r/g, '')
    .trim();
}

function parseConsoleEvent(line) {
  const text = consoleLineText(line);
  if (!text) return null;
  // Player chat is handled separately. Skip anything that starts with the
  // "<name>" prefix so a message about an advancement never becomes an event.
  if (/<\s*[^<>]{1,32}\s*>/.test(text)) return null;

  const advancement = text.match(ADVANCEMENT_PATTERN);
  if (advancement) {
    const player = cleanPlayerName(advancement[1]);
    const title = advancement[3].trim();
    if (!player || !title) return null;
    const phrase = advancement[2].toLowerCase();
    const kind = phrase.includes('challenge') ? 'challenge' : phrase.includes('goal') ? 'goal' : 'advancement';
    return { type: 'achievement', kind, player, title };
  }

  // Strip log prefixes like "[12:34:56] [Server thread/INFO]:" and the
  // Bedrock "System chat:" tag before checking the message. The player name
  // has to be the first real word on the line.
  const body = text
    .replace(/^(?:\[[^\]]{1,80}\]\s*)+:?\s*/, '')
    .replace(/^System chat:\s+/i, '')
    .replace(/^System:\s+/i, '');

  const activity = body.match(JOIN_LEAVE_PATTERN);
  if (activity) {
    const phrase = activity[2].toLowerCase();
    const direction = phrase.includes('joined') || phrase.includes('logged in') ? 'join' : 'leave';
    const player = cleanPlayerName(activity[1]);
    if (!player || /^(server|console)$/i.test(player)) return null;
    return { type: 'activity', direction, player };
  }

  const death = body.match(/^([A-Za-z0-9_]{1,16})(?:\[[^\]]*\])?\s+(.+)$/);
  if (!death) return null;
  const player = cleanPlayerName(death[1]);
  const detail = death[2].trim();
  if (!player || !detail || !DEATH_PATTERN.test(detail)) return null;
  return { type: 'death', player, detail: detail.slice(0, 300) };
}

// Every chat line is forwarded the instant Aternos sends it. There is no
// batching delay at all: only lines that are already waiting when a send
// starts are joined into the same message, so ordinary chat and spam both
// appear immediately.
const CONSOLE_CHAT_BACKLOG = 200;
// Messages kept in flight at once. Discord allows five requests per five
// seconds per channel; two parallel sends keeps a spam burst moving without
// tripping the limit and creating a long retry backlog.
const CONSOLE_CHAT_MAX_INFLIGHT = 2;

function consoleChatLine(chat, showHeads, guildId, link = null) {
  // Reuse a head emoji that was uploaded by an older version when one is
  // already available. This lookup never uploads, so live chat cannot consume
  // new emoji slots. Players without a cached face simply keep a plain name
  // instead of the old 👤 placeholder.
  const head = headMarkForLink(link, chat.player, guildId, showHeads);
  const prefix = head ? head + ' ' : '';
  return (prefix + '**' + chat.player + '** ➔ ' + chat.message).slice(0, 2000);
}

// A batch is split by the exact lines that will be sent, so heads uploaded for
// one player never push a near-limit message over Discord's 2000 characters.
function consoleChatBatches(chats, showHeads, guildId, link = null) {
  const batches = [];
  let lines = [];
  let length = 0;
  for (const chat of chats) {
    const line = consoleChatLine(chat, showHeads, guildId, link);
    const nextLength = length + (lines.length ? 1 : 0) + line.length;
    if (lines.length && nextLength > 2000) {
      batches.push(lines);
      lines = [];
      length = 0;
    }
    lines.push(line);
    length += (lines.length > 1 ? 1 : 0) + line.length;
  }
  if (lines.length) batches.push(lines);
  return batches;
}

// A head is uploaded before the first chat line that needs it, so the message
// is sent complete; it is never sent and then edited. Only the newest heads
// are kept (HEAD_STORAGE_LIMIT) and older ones are deleted again.
const HEAD_PREPARE_TIMEOUT_MS = 2_500;
// Chat can wait a little for a face to appear in full. Command replies must
// never stall on the skin hosts, so they give up quickly and fall back to names.
const HEAD_PREPARE_COMMAND_TIMEOUT_MS = 1_200;

// Upload a missing face once, then remember it for a few minutes. Returning
// players and a spamming player then cost no head lookup, and a face that is
// still uploading is not requested twice.
const HEAD_LOOKUP_TTL_MS = 10 * 60_000;
const headLookups = new Map();

function headKnown(name, guildId) {
  const key = String(guildId || '') + ':' + String(name || '').toLowerCase();
  const seen = headLookups.get(key);
  return seen ? Date.now() - seen < HEAD_LOOKUP_TTL_MS : false;
}

function rememberHeadLookup(names, guildId) {
  const now = Date.now();
  for (const name of names) {
    const key = String(guildId || '') + ':' + String(name).toLowerCase();
    headLookups.delete(key);
    headLookups.set(key, now);
  }
  while (headLookups.size > HEAD_CACHE_LIMIT) headLookups.delete(headLookups.keys().next().value);
}

async function prepareConsoleChatHeads(chats, guildId, client = activeClient, uploader = syncHeadEmojis, timeoutMs = HEAD_PREPARE_TIMEOUT_MS) {
  if (!client) return;
  const names = [...new Set(chats.map((chat) => cleanPlayerName(chat.player)).filter(Boolean))]
    .filter((name) => !headEmoji(name, guildId) && !headKnown(name, guildId));
  if (!names.length) return;
  const guild = client.guilds.cache.get(String(guildId)) || null;
  const work = Promise.all(names.map((name) => ensureHeadEmoji(name, guildId, guild, client, uploader)))
    .finally(() => rememberHeadLookup(names, guildId));
  let timer = null;
  const deadline = new Promise((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
    timer.unref?.();
  });
  await Promise.race([work, deadline]);
  clearTimeout(timer);
}

// Bedrock skin APIs only return Java skins, so every Bedrock player uses the
// same Steve face. With heads off, Bedrock gets a plain bullet instead of a
// blank space.
function isBedrockLink(link) {
  return serverEdition(link) === 'bedrock';
}

function headMarkForLink(link, name, guildId, showHeads) {
  if (isBedrockLink(link)) {
    if (!showHeads) return '•';
    return headEmoji('Steve', guildId) || '•';
  }
  if (!showHeads) return '';
  return headEmoji(name, guildId) || '';
}

function prepareHeadsForLink(chats, guildId, link, timeoutMs = HEAD_PREPARE_TIMEOUT_MS) {
  const prepared = isBedrockLink(link)
    ? [{ player: 'Steve' }]
    : chats;
  return prepareConsoleChatHeads(prepared, guildId, activeClient, syncHeadEmojis, timeoutMs);
}

async function relayConsoleChatsForLink(link, chats) {
  // Bedrock console output does not expose player chat in the same format, so
  // live chat is Java-only. Achievements/deaths/joins still work if enabled.
  if (isBedrockLink(link)) return;
  if (!shouldStreamLiveChat(link) || getLink(link.id) !== link) return;
  const settings = getGuildSettings(link.guildId);
  if (!settings.liveChatChannelId || !activeClient) return;
  let channel = activeClient.channels.cache.get(settings.liveChatChannelId);
  if (!channel) channel = await activeClient.channels.fetch(settings.liveChatChannelId).catch(() => null);
  if (!channel?.isTextBased?.()) return;

  if (getLink(link.id) !== link) return;
  const latest = getGuildSettings(link.guildId);
  if (!latest.liveChatChannelId || latest.liveChatChannelId !== channel.id) return;

  let showHeads = latest.playerHeads;
  if (showHeads) {
    await prepareHeadsForLink(chats, link.guildId, link).catch((err) => {
      consoleLogLimited('heads:' + link.guildId, 'warn', '[console] could not prepare chat heads: ' + (err?.message || err), 300_000);
    });
  }
  if (getLink(link.id) !== link) return;
  showHeads = getGuildSettings(link.guildId).playerHeads;
  const batches = consoleChatBatches(chats, showHeads, link.guildId, link);
  let index = 0;
  for (const lines of batches) {
    const content = lines.join('\n');
    await channel.send({ content, allowedMentions: { parse: [] } });
    const chunk = chats.slice(index, index + lines.length);
    index += lines.length;
    rememberSentChats(link, channel.id, chunk);
  }
}

// One Aternos console is shared by every guild that linked the same server.
// Fan each chat line out to all of their channels. A guild linked twice (two
// users, same server) is collapsed to one channel by the seen set.
async function relayConsoleChats(link, chats) {
  if (!chats?.length) return;
  const channelIds = new Set();
  const jobs = [];
  for (const subscriber of consoleSubscribers(link)) {
    const channelId = getGuildSettings(subscriber.guildId).liveChatChannelId;
    if (!channelId || channelIds.has(channelId)) continue;
    channelIds.add(channelId);
    jobs.push(relayConsoleChatsForLink(subscriber, chats).catch((err) => {
      consoleLogLimited('forward:' + subscriber.guildId, 'warn', '[console] could not forward chat: ' + (err?.message || err), 300_000);
    }));
  }
  if (jobs.length) await Promise.allSettled(jobs);
}

function consoleEventEnabled(settings, event) {
  if (event.type === 'achievement') return settings.chatAchievements;
  if (event.type === 'death') return settings.chatDeaths;
  if (event.type === 'activity') return settings.chatJoins;
  return false;
}

function achievementSentence(event) {
  const phrase = event.kind === 'challenge'
    ? 'completed the challenge'
    : event.kind === 'goal' ? 'reached the goal' : 'made the advancement';
  return event.player + ' has ' + phrase;
}

function cleanAlertText(value) {
  return String(value).replace(/\x60/g, "'").replace(/\r?\n/g, ' ').trim();
}

function advancementWikiUrl(title) {
  // MediaWiki section anchors use underscores for spaces, and the fragment has
  // to be URL-encoded while keeping the anchor's punctuation readable.
  const anchor = String(title).trim().replace(/ /g, '_');
  return 'https://minecraft.wiki/w/Advancement#' + encodeURIComponent(anchor);
}

function consoleAchievementEmbed(event, head = '') {
  const sentence = cleanAlertText(achievementSentence(event)).slice(0, 240);
  const title = cleanAlertText(event.title).slice(0, 120);
  // The sentence is bold white text and the achievement name is one bold masked
  // link, so the title reads as a colorful highlight. A link label cannot hold
  // a bracket (Discord prints the backslash when it is escaped and ends the
  // label on a bare one), so the brackets stay outside the link: they keep
  // Minecraft's [Title] framing while the underline stops cleanly after the
  // name instead of running on under the sentence.
  const url = advancementWikiUrl(title);
  const safeTitle = title.replace(/\[/g, '(').replace(/\]/g, ')');
  const linkedTitle = '［[**' + safeTitle + '**](' + url + ')］';
  const description = (head ? head + ' ' : '') + '**' + sentence + '**\u2009' + linkedTitle;
  return new EmbedBuilder()
    .setColor(event.kind === 'challenge' ? 0xAA00AA : 0x55FF55)
    .setDescription(description);
}

function consoleDeathEmbed(event, head = '') {
  const text = cleanAlertText(event.detail).slice(0, 1900);
  const description = (head ? head + ' ' : '') + '**' + cleanAlertText(event.player) + '** ' + text;
  return new EmbedBuilder()
    .setColor(0xed4245)
    .setDescription(description.slice(0, 3900));
}

function consoleActivityEmbed(event, head = '') {
  const phrase = event.direction === 'join' ? 'joined the game' : 'left the game';
  const description = (head ? head + ' ' : '') + '**' + cleanAlertText(event.player) + '** ' + phrase;
  return new EmbedBuilder()
    .setColor(0xf5b800)
    .setDescription(description.slice(0, 3900));
}

async function relayConsoleEventForLink(link, event) {
  if (!shouldStreamLiveChat(link) || getLink(link.id) !== link) return;
  const settings = getGuildSettings(link.guildId);
  if (!settings.liveChatChannelId || !activeClient || !consoleEventEnabled(settings, event)) return;
  let channel = activeClient.channels.cache.get(settings.liveChatChannelId);
  if (!channel) channel = await activeClient.channels.fetch(settings.liveChatChannelId).catch(() => null);
  if (!channel?.isTextBased?.()) return;

  if (getLink(link.id) !== link) return;
  let latest = getGuildSettings(link.guildId);
  if (!latest.liveChatChannelId || latest.liveChatChannelId !== channel.id || !consoleEventEnabled(latest, event)) return;
  if (latest.playerHeads) {
    await prepareHeadsForLink([{ player: event.player }], link.guildId, link).catch((err) => {
      consoleLogLimited('eventheads:' + link.guildId, 'warn', '[console] could not prepare event head: ' + (err?.message || err), 300_000);
    });
    if (getLink(link.id) !== link) return;
    latest = getGuildSettings(link.guildId);
    if (!latest.liveChatChannelId || latest.liveChatChannelId !== channel.id || !consoleEventEnabled(latest, event)) return;
  }
  const head = headMarkForLink(link, event.player, link.guildId, latest.playerHeads);
  const embed = event.type === 'achievement'
    ? consoleAchievementEmbed(event, head)
    : event.type === 'death'
      ? consoleDeathEmbed(event, head)
      : consoleActivityEmbed(event, head);
  await channel.send({
    embeds: [embed],
    allowedMentions: { parse: [] },
  });
}

// Same fan-out rules as chat: every guild that linked this server gets the
// event once, and each guild uses its own head emoji and toggle state.
async function relayConsoleEvent(link, event) {
  const channelIds = new Set();
  const jobs = [];
  for (const subscriber of consoleSubscribers(link)) {
    const settings = getGuildSettings(subscriber.guildId);
    if (!settings.liveChatChannelId || !consoleEventEnabled(settings, event)) continue;
    if (channelIds.has(settings.liveChatChannelId)) continue;
    channelIds.add(settings.liveChatChannelId);
    jobs.push(relayConsoleEventForLink(subscriber, event).catch((err) => {
      consoleLogLimited('forwardevent:' + subscriber.guildId, 'warn', '[console] could not forward event: ' + (err?.message || err), 300_000);
    }));
  }
  if (jobs.length) await Promise.allSettled(jobs);
}

function dispatchConsoleEvent(state, event) {
  if (!state || state.closed) return;
  state.sending = (state.sending || 0) + 1;
  const task = (async () => {
    try {
      await state.inflight.acquire();
      try {
        if (!state.closed) await relayConsoleEvent(state.link, event);
      } finally {
        state.inflight.release();
      }
    } catch (err) {
      consoleLogLimited('consoleevent:' + (consoleStreamKey(state.link) || state.link.id), 'warn', '[console] could not post event: ' + (err?.message || err), 300_000);
    } finally {
      state.sending -= 1;
      if (state.sending < CONSOLE_CHAT_MAX_INFLIGHT && state.pendingChats.length && !state.closed) flushConsoleChats(state);
    }
  })();
  task.catch(() => {});
}

// Small FIFO limiter: lets a few sends run at once instead of one at a time.
function createLimiter(max) {
  let active = 0;
  const waiting = [];
  const release = () => {
    active -= 1;
    const next = waiting.shift();
    if (next) {
      active += 1;
      next();
    }
  };
  return {
    acquire: () => new Promise((resolve) => {
      if (active < max) {
        active += 1;
        resolve();
        return;
      }
      waiting.push(resolve);
    }),
    release,
  };
}

function flushConsoleChats(state) {
  if (!state) return null;
  const chats = state.pendingChats.splice(0);
  if (!chats.length || state.closed) return null;
  // Sends are launched side by side (bounded by CONSOLE_CHAT_MAX_INFLIGHT)
  // instead of one after another, so a burst is not serialized behind each
  // message's REST round-trip.
  state.sending = (state.sending || 0) + 1;
  const task = (async () => {
    try {
      await state.inflight.acquire();
      try {
        if (!state.closed) await relayConsoleChats(state.link, chats);
      } finally {
        state.inflight.release();
      }
    } catch (err) {
      console.warn('[console] could not forward chat: ' + err.message);
    } finally {
      state.sending -= 1;
      // Lines that arrived during this send are forwarded right away, with no
      // timer, so a burst keeps moving at full speed.
      if (state.sending < CONSOLE_CHAT_MAX_INFLIGHT && state.pendingChats.length && !state.closed) flushConsoleChats(state);
    }
  })();
  task.catch(() => {});
  return task;
}

function queueConsoleChat(state, chat) {
  if (!state || state.closed) return;
  // Lines that arrive while a message is already being sent travel together in
  // the next one; this keeps a spam burst from turning into a long backlog
  // while still forwarding the first line with no delay whatsoever.
  if (state.pendingChats.length >= CONSOLE_CHAT_BACKLOG) state.pendingChats.shift();
  state.pendingChats.push(chat);
  if (state.sending >= CONSOLE_CHAT_MAX_INFLIGHT) return;
  flushConsoleChats(state);
}

// Drop a console state and its socket completely. Used by the explicit stop
// path, the watchdog, and the reconnect timer. Keeping the socket close and the
// map cleanup in one place prevents half-dead states from lingering.
function teardownConsoleState(state) {
  if (!state) return;
  state.closed = true;
  stopConsoleReplayGate(state);
  if (state.startTimer) clearTimeout(state.startTimer);
  clearConsoleStreamRetry(state);
  if (state.connectTimer) clearTimeout(state.connectTimer);
  if (state.keepaliveTimer) clearInterval(state.keepaliveTimer);
  if (state.reconnectTimer) clearTimeout(state.reconnectTimer);
  state.startTimer = null;
  state.streamRetryTimer = null;
  state.connectTimer = null;
  state.keepaliveTimer = null;
  state.reconnectTimer = null;
  state.pendingChats.length = 0;
  state.opened = false;
  state.streamReady = false;
  state.gatewayReady = false;
  state.pendingStreamStart = false;

  const socket = state.ws;
  state.ws = null;
  if (socket) {
    try {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      socket.removeAllListeners?.();
    } catch {}
    try { socket.close(1000, 'live chat stopped'); } catch {}
  }

  const linkId = String(state.link?.id || '');
  if (linkId && consoleStreams.get(linkId) === state) consoleStreams.delete(linkId);
  const key = consoleStreamKey(state.link);
  if (key && consoleStreamKeys.get(key) === state) consoleStreamKeys.delete(key);
}

function scheduleConsoleReconnect(state) {
  if (!state || state.closed || state.reconnectTimer) return;
  if (!hasConsoleSubscribers(state.link) || getLink(state.link.id) !== state.link) {
    stopConsoleForLink(state.link.id);
    return;
  }
  if (state.attempt >= CONSOLE_MAX_RETRIES) {
    stopConsoleForLink(state.link.id);
    return;
  }

  // The attempt counter only resets after a socket stayed up long enough to be
  // called healthy. Otherwise a flapping gateway turns into a five-second loop.
  if (state.readyAt && Date.now() - state.readyAt >= CONSOLE_STABLE_MS) state.attempt = 0;
  const backoff = Math.min(CONSOLE_RETRY_SLOW_MS, CONSOLE_RETRY_BASE_MS * 2 ** Math.min(state.attempt, 6));
  const delay = Math.max(1_000, Math.round(backoff * (0.85 + Math.random() * 0.3)));
  state.attempt += 1;
  const nextAttempt = state.attempt;

  state.reconnectTimer = setTimeout(() => {
    state.reconnectTimer = null;
    if (state.closed) return;
    if (!hasConsoleSubscribers(state.link)) {
      stopConsoleForLink(state.link.id);
      return;
    }
    // Rebuild the state from scratch. Reusing a socket that Aternos already
    // reset is what produced "connection not found" errors in the old loop.
    const link = state.link;
    const key = consoleStreamKey(link) || link.id;
    teardownConsoleState(state);
    if (Number(consoleCooldowns.get(key) || 0) > Date.now()) return;
    syncConsoleForLink(link, nextAttempt);
  }, delay);
  state.reconnectTimer.unref?.();

  // Reconnects are routine; logging every attempt filled the console during a
  // network hiccup. Only report one every few minutes.
  consoleLogLimited(
    'reconnect:' + String(state.link.id),
    'warn',
    '[console] disconnected from ' + displayAddress(state.link) + '; retrying in ' + Math.round(delay / 1000) + 's.',
    300_000,
  );
}

function consoleHandshakeHeaders(link) {
  const cookies = ['ATERNOS_SESSION=' + link.sessionCookie];
  if (link.serverCookie) cookies.push('ATERNOS_SERVER=' + link.serverCookie);
  return {
    Cookie: cookies.join('; '),
    Origin: 'https://aternos.org',
    Referer: 'https://aternos.org/',
    'Accept-Language': 'en-US,en;q=0.9',
  };
}

function handleConsoleOpen(state) {
  if (state.closed) {
    try { state.ws?.close(1000, 'live chat stopped'); } catch {}
    return;
  }
  stopConsoleReplayGate(state);
  state.opened = true;
  state.openedAt = Date.now();
  state.gatewayReady = false;
  state.statusKnown = false;
  state.serverStatus = 'unknown';
  state.pendingStreamStart = false;
  if (state.connectTimer) clearTimeout(state.connectTimer);
  state.connectTimer = null;
  // Aternos pushes a status packet on this socket by default. Wait for it so
  // an offline server never gets a console request, but keep a short fallback
  // for gateways that delay the first status update.
  state.startTimer = setTimeout(() => {
    if (state.closed || state.streamReady) return;
    if (!state.statusKnown || isConsoleStatusActive(state.serverStatus)) {
      beginConsoleStream(state, true);
    }
  }, 3_000);
  state.startTimer.unref?.();
  startConsoleKeepalive(state);
}

function handleConsoleMessage(state, raw) {
  if (state.closed) return;
  let packet;
  try { packet = JSON.parse(String(raw)); } catch { return; }
  if (!packet || typeof packet !== 'object') return;
  // Hermes sends server status updates on every socket by default. Use them
  // as the source of truth for whether a console can exist: while the server
  // is stopped, a console request only produces a disconnected packet.
  if (packet.type === 'status') {
    let info = packet.message;
    if (typeof info === 'string') {
      try { info = JSON.parse(info); } catch { return; }
    }
    if (!info || typeof info !== 'object') return;
    const mapped = mapStatus(info);
    state.statusKnown = true;
    state.serverStatus = mapped.status;
    if (state.startTimer) clearTimeout(state.startTimer);
    state.startTimer = null;
    clearConsoleStreamRetry(state);
    if (mapped.status === 'online') nudgeStartNotification(state.link?.id);
    if (isConsoleStatusActive(mapped.status)) {
      // Do not reset the reconnect backoff here. An online status does not
      // prove the console stream started; only markConsoleReady does that.
      if (!state.streamReady) beginConsoleStream(state, true);
    } else {
      // The console stream does not exist while the server is offline, queued,
      // preparing, stopping, or saving. Keep the socket open for the next
      // status packet instead of reconnecting every few seconds.
      state.streamReady = false;
      state.pendingStreamStart = false;
      stopConsoleReplayGate(state);
    }
    return;
  }
  if (packet.type === 'reload') {
    // Aternos sends this when the server page changed (start, stop, restart)
    // or the console session ended. It is not proof that the saved Aternos
    // session is invalid, so keep the socket and wait for the new status.
    state.streamReady = false;
    state.pendingStreamStart = false;
    stopConsoleReplayGate(state);
    state.reloads = (state.reloads || 0) + 1;
    const now = Date.now();
    if (now - Number(state.lastConsoleCloseLogAt || 0) > 60_000) {
      state.lastConsoleCloseLogAt = now;
      console.warn('[console] Aternos reloaded the console for ' + displayAddress(state.link) + '; waiting for it to be ready.');
    }
    scheduleConsoleStreamRetry(state);
    return;
  }
  if (packet.type === 'disconnected') {
    // The Minecraft server stopped or restarted. Do not immediately request
    // the stream again: Hermes answers that with another disconnected packet
    // until the server is actually running. The status stream wakes us up.
    state.streamReady = false;
    state.pendingStreamStart = false;
    stopConsoleReplayGate(state);
    if (state.startTimer) clearTimeout(state.startTimer);
    state.startTimer = null;
    const wasActive = isConsoleStatusActive(state.serverStatus);
    // If the last known state was active, this may be a transient console
    // close while the server is still running. Let the delayed retry recover
    // it. If the server was already offline/stopping, remember that and wait
    // for the next status packet instead of probing a dead console.
    if (packet.data === 'server' && !wasActive) {
      state.serverStatus = 'offline';
      state.statusKnown = true;
    }
    const now = Date.now();
    // Closing the console as part of a normal stop/restart is expected and
    // must not fill the logs. Only report a close that interrupts an online
    // stream, at most once a minute.
    if (wasActive && now - Number(state.lastConsoleCloseLogAt || 0) > 60_000) {
      state.lastConsoleCloseLogAt = now;
      console.warn('[console] Aternos closed the server console for ' + displayAddress(state.link) + '; retrying when the server is ready.');
    }
    scheduleConsoleStreamRetry(state);
    return;
  }
  if (packet.type === 'ready') {
    state.gatewayReady = true;
    const active = state.statusKnown && isConsoleStatusActive(state.serverStatus);
    if (!state.streamReady && (state.pendingStreamStart || active)) {
      if (state.startTimer) clearTimeout(state.startTimer);
      state.startTimer = null;
      state.pendingStreamStart = false;
      beginConsoleStream(state, true);
    } else if (state.statusKnown) {
      // Offline/queue/preparing: the status handler deliberately skipped the
      // console request. Leave it skipped.
      if (state.startTimer) clearTimeout(state.startTimer);
      state.startTimer = null;
      state.pendingStreamStart = false;
    }
    return;
  }
  if (packet.type === 'connected') {
    // Some gateway versions omit the console "started" packet, so treat a
    // connected console as ready as soon as it arrives.
    markConsoleReady(state, { gate: true });
    return;
  }
  if (packet.type === 'started' && (!packet.stream || packet.stream === 'console')) {
    markConsoleReady(state, { gate: true });
    return;
  }
  // Aternos normally tags console lines with stream: "console", but tolerate
  // older/newer gateways that only send type: "line".
  if (packet.type !== 'line' || (packet.stream && packet.stream !== 'console')) return;
  // A line proves the stream is live even when Aternos skipped its
  // confirmation packets.
  markConsoleReady(state);
  // The vanilla "Done (…s)!" line is the exact moment the server finishes
  // starting. Check the auto-status job right away if the status packet has
  // not arrived yet.
  if (/\bDone \([\d.]+s\)!/.test(String(packet.data || ''))) {
    nudgeStartNotification(state.link?.id);
  }
  // Ignore replays of earlier console output; only new chat after the
  // stream started belongs in Discord.
  if (!state.streamReady) return;
  // Achievements and deaths are skipped while the replay guard is active so a
  // reconnect cannot repost old events from Aternos's console buffer.
  const event = parseConsoleEvent(packet.data);
  if (event) {
    if (state.replayGate) return;
    dispatchConsoleEvent(state, event);
    return;
  }
  // Bedrock console output does not carry normal player chat, so do not queue
  // or upload heads for it.
  if (isBedrockLink(state.link)) return;
  const chat = parsePlayerChat(packet.data);
  if (!chat) return;
  // Suppress only the replayed prefix after a console stream starts. Once the
  // saved anchor is matched, normal forwarding resumes with no deduplication,
  // so repeated identical live messages are still all delivered.
  if (!acceptConsoleChat(state, chat)) return;
  // Start uploading a new player's face the moment they type, in parallel with
  // the send itself, so their very next line already carries the head.
  if (getGuildSettings(state.link.guildId).playerHeads && !headEmoji(chat.player, state.link.guildId)) {
    prepareHeadsForLink([chat], state.link.guildId, state.link).catch(() => {});
  }
  queueConsoleChat(state, chat);
}

function blockConsoleFor(link, code) {
  const key = consoleStreamKey(link) || String(link?.id || '');
  const until = Date.now() + CONSOLE_BLOCK_COOLDOWN_MS;
  if (key) consoleCooldowns.set(key, until);
  while (consoleCooldowns.size > 200) consoleCooldowns.delete(consoleCooldowns.keys().next().value);
  const suffix = code ? ' (HTTP ' + code + ')' : '';
  consoleLogLimited(
    'blocked:' + key,
    'warn',
    '[console] handshake rejected for ' + displayAddress(link) + suffix + '. Live chat is paused for 30 minutes; re-link the Aternos session if it keeps failing.',
    CONSOLE_BLOCK_COOLDOWN_MS,
  );
  const state = findConsoleState(link);
  if (state) teardownConsoleState(state);
  else stopConsoleForLink(link.id);
}

function handleConsoleError(state, message) {
  if (state.closed) return;
  const text = String(message || 'unknown socket error').slice(0, 300);
  // wreq reports this after a socket has already been closed or replaced.
  // It is not a connection failure and used to look like a reconnect loop.
  if (/connection not found|not opened|already closed/i.test(text)) return;
  const status = text.match(/\b(401|403)\b/);
  if (status) {
    blockConsoleFor(state.link, status[1]);
    return;
  }
  // A reset from Aternos or the host network is transient. Keep one line per
  // server every couple of minutes instead of one per socket attempt, and make
  // sure the reconnect timer is armed even if a close event never follows.
  consoleLogLimited(
    'sockerr:' + (consoleStreamKey(state.link) || state.link.id),
    'warn',
    '[console] socket error for ' + displayAddress(state.link) + ': ' + text + ' (reconnecting quietly).',
    120_000,
  );
  if (!state.opened || state.ws?.readyState !== 1) scheduleConsoleReconnect(state);
}

function handleConsoleClose(state, code) {
  stopConsoleReplayGate(state);
  if (state.connectTimer) clearTimeout(state.connectTimer);
  state.connectTimer = null;
  if (state.startTimer) clearTimeout(state.startTimer);
  state.startTimer = null;
  clearConsoleStreamRetry(state);
  if (state.keepaliveTimer) clearInterval(state.keepaliveTimer);
  state.keepaliveTimer = null;
  state.ws = null;
  state.streamReady = false;
  state.gatewayReady = false;
  state.pendingStreamStart = false;
  state.opened = false;
  if (state.closed) return;
  // These codes mean Aternos refused or revoked the console session. Retrying
  // a minute later only creates the same close again, so pause and say why.
  if ([1008, 4001, 4003, 4401, 4403].includes(Number(code))) {
    blockConsoleFor(state.link, code);
    return;
  }
  scheduleConsoleReconnect(state);
}

async function connectConsoleSocket(state) {
  if (state.closed || state.connecting) return;
  state.connecting = true;
  const streamKey = consoleStreamKey(state.link) || String(state.link.id);
  try {
    const headers = consoleHandshakeHeaders(state.link);
    const wreq = await loadWreq();
    if (state.closed) return;

    consoleLogLimited('connect:' + streamKey, 'log', '[console] connecting with browser TLS for ' + displayAddress(state.link) + '.', 300_000);

    if (wreq?.WebSocket) {
      let socket;
      try {
        socket = new wreq.WebSocket(CONSOLE_URL, {
          browser: 'chrome',
          os: 'windows',
          headers,
          maxFrameSize: 2_000_000,
          maxMessageSize: 2_000_000,
        });
      } catch (err) {
        consoleLogLimited('create:' + streamKey, 'warn', '[console] browser socket could not start for ' + displayAddress(state.link) + ': ' + err.message, 300_000);
        scheduleConsoleReconnect(state);
        return;
      }
      if (state.closed) {
        try { socket.close(1000, 'live chat stopped'); } catch {}
        return;
      }
      state.ws = socket;
      state.transport = 'wreq';
      socket.onopen = () => handleConsoleOpen(state);
      socket.onmessage = (event) => handleConsoleMessage(state, event?.data);
      socket.onerror = (event) => handleConsoleError(state, event?.message || event?.error?.message || 'browser socket error');
      socket.onclose = (event) => handleConsoleClose(state, event?.code);
    } else {
      let socket;
      try {
        socket = new WebSocket(CONSOLE_URL, {
          headers: {
            ...headers,
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
          },
          handshakeTimeout: 15_000,
          perMessageDeflate: false,
        });
      } catch (err) {
        consoleLogLimited('create:' + streamKey, 'warn', '[console] could not create socket for ' + displayAddress(state.link) + ': ' + err.message, 300_000);
        scheduleConsoleReconnect(state);
        return;
      }
      if (state.closed) {
        try { socket.close(); } catch {}
        return;
      }
      state.ws = socket;
      state.transport = 'ws';
      socket.on('open', () => handleConsoleOpen(state));
      socket.on('message', (raw) => handleConsoleMessage(state, raw));
      socket.on('unexpected-response', (req, res) => {
        const code = Number(res?.statusCode) || 0;
        handleConsoleError(state, 'HTTP ' + (code || '?'));
        try { res?.resume?.(); } catch {}
        try { req?.destroy?.(); } catch {}
      });
      socket.on('error', (err) => handleConsoleError(state, err?.message));
      socket.on('close', (code) => handleConsoleClose(state, code));
    }

    state.connectTimer = setTimeout(() => {
      if (state.closed || state.opened) return;
      consoleLogLimited('timeout:' + streamKey, 'warn', '[console] handshake timed out for ' + displayAddress(state.link) + '; retrying quietly.', 300_000);
      try { state.ws?.close(); } catch {}
      scheduleConsoleReconnect(state);
    }, 20_000);
    state.connectTimer.unref?.();
  } finally {
    state.connecting = false;
  }
}

function syncConsoleForLink(link, attempt = 0) {
  if (!link) return;
  if (!shouldStreamLiveChat(link)) {
    stopConsoleForLink(link.id);
    return;
  }
  if (consoleStreams.has(String(link.id))) return;

  // Two users in the same guild can link the same Aternos server, and the same
  // account can be linked in several guilds. Hermes allows one console socket
  // per server, so every link for this account+server shares one stream. The
  // chat relay fans the lines back out to each guild's channel.
  const key = consoleStreamKey(link);
  if (key) {
    const shared = consoleStreamKeys.get(key);
    if (shared && !shared.closed) return;
    if (Number(consoleCooldowns.get(key) || 0) > Date.now()) return;
  }
  if (consoleStreams.size >= CONSOLE_MAX_STREAMS) return;

  const state = {
    link,
    ws: null,
    transport: '',
    connecting: false,
    started: false,
    streamReady: false,
    gatewayReady: false,
    statusKnown: false,
    serverStatus: 'unknown',
    pendingStreamStart: false,
    opened: false,
    closed: false,
    attempt: Math.max(0, Number(attempt) || 0),
    startTimer: null,
    streamRetryTimer: null,
    connectTimer: null,
    keepaliveTimer: null,
    reconnectTimer: null,
    sending: 0,
    lastConsoleCloseLogAt: 0,
    createdAt: Date.now(),
    openedAt: 0,
    readyAt: 0,
    lastStartAt: 0,
    lastStartRetryAt: 0,
    pendingChats: [],
    inflight: createLimiter(CONSOLE_CHAT_MAX_INFLIGHT),
  };
  consoleStreams.set(String(link.id), state);
  if (key) consoleStreamKeys.set(key, state);
  connectConsoleSocket(state).catch((err) => {
    if (!state.closed) {
      consoleLogLimited('failed:' + (key || link.id), 'warn', '[console] connection failed for ' + displayAddress(link) + ': ' + (err?.message || err), 300_000);
      scheduleConsoleReconnect(state);
    }
  });
}

function stopConsoleForLink(linkId) {
  const state = consoleStreams.get(String(linkId));
  if (!state) return;
  // Another guild may still be using the same server. Move the socket to that
  // surviving link instead of tearing down a stream the other guild needs.
  const key = consoleStreamKey(state.link);
  const survivors = [...links.values()].filter((candidate) => (
    String(candidate.id) !== String(linkId)
    && key
    && consoleStreamKey(candidate) === key
    && shouldStreamLiveChat(candidate)
  ));
  if (survivors.length) {
    consoleStreams.delete(String(linkId));
    state.link = survivors[0];
    consoleStreams.set(String(state.link.id), state);
    return;
  }
  teardownConsoleState(state);
}

function syncConsolesForGuild(guildId) {
  if (!guildId) return;
  for (const link of links.values()) {
    if (String(link.guildId) !== String(guildId)) continue;
    // Turning live chat back on or picking a channel is an explicit retry.
    // Drop any paused-handshake cooldown for that server.
    const key = consoleStreamKey(link);
    if (key) consoleCooldowns.delete(key);
    syncConsoleForLink(link);
  }
}

function resumePersistedConsoles() {
  for (const link of links.values()) syncConsoleForLink(link);
}

// Aternos keeps the saved console socket only for a while. After a bot
// restart, a start/stop/restart, or a dropped gateway the stream could be
// missing with live chat still enabled, and nothing ever re-created it. This
// watchdog makes live chat self-heal instead of waiting for the channel to be
// re-selected in /settings.
let consoleWatchdog = null;
function startConsoleWatchdog() {
  if (consoleWatchdog) return;
  consoleWatchdog = setInterval(() => {
    if (!activeClient?.isReady?.()) return;
    for (const link of links.values()) {
      if (!shouldStreamLiveChat(link)) continue;
      const key = consoleStreamKey(link);
      if (key && Number(consoleCooldowns.get(key) || 0) > Date.now()) continue;
      const state = findConsoleState(link);
      if (!state) {
        syncConsoleForLink(link);
        continue;
      }
      if (state.closed || state.streamReady) continue;
      // A socket that died without a close event used to leave this state
      // parked forever: beginConsoleStream cannot send on a non-open socket and
      // nothing ever replaced it. Recycle the whole state instead.
      if (!state.ws || state.ws.readyState !== 1) {
        if (!state.reconnectTimer && !state.connecting && Date.now() - Number(state.createdAt || 0) >= 30_000) {
          scheduleConsoleReconnect(state);
        }
        continue;
      }
      // Do not probe a stopped/queued server for its console. Hermes only
      // creates a console stream while the server is running; the status
      // handler starts it when the server comes back.
      if (state.statusKnown && !isConsoleStatusActive(state.serverStatus)) continue;
      const openedAt = Number(state.openedAt) || Number(state.createdAt) || 0;
      const age = openedAt ? Date.now() - openedAt : 0;
      if (age < 60_000) continue;
      // Re-request quietly. Cycling the whole socket here caused a reconnect
      // loop and "WebSocket connection not found" errors whenever Aternos was
      // slow to confirm; an open socket is still useful and will confirm as
      // soon as the server produces console output.
      if (Date.now() - Number(state.lastStartRetryAt || 0) >= 55_000) {
        state.lastStartRetryAt = Date.now();
        beginConsoleStream(state, true);
      }
    }
  }, 60_000);
  consoleWatchdog.unref?.();
}

function stopAllConsoles() {
  for (const state of new Set(consoleStreams.values())) teardownConsoleState(state);
  consoleStreams.clear();
  consoleStreamKeys.clear();
}


// ---------------------------------------------------------------------------
// Automatic start notifications
// ---------------------------------------------------------------------------
const startNotifications = new Map();

// Online notices are ephemeral follow-ups, so Discord keeps them on screen
// until they are deleted. Remember the latest one per person/channel and per
// server so an older "Join now!" cannot survive the next command.
const onlineNotices = new Map();
const ONLINE_NOTICE_LIMIT = 200;

function onlineNoticeKey(userId, channelId) {
  return String(userId || 'unknown') + ':' + String(channelId || 'dm');
}

async function deleteOnlineNoticeKey(key) {
  const previous = onlineNotices.get(key);
  onlineNotices.delete(key);
  if (!previous) return;

  let lastError = null;
  // Ephemeral follow-ups cannot be deleted through the channel API; Discord
  // only accepts the interaction webhook route. Use the token captured when
  // the notice was sent, like deletePreviousReply does.
  const age = Date.now() - Number(previous.at || 0);
  if (previous.applicationId && previous.token && previous.messageId && age < 14.5 * 60_000) {
    const rest = activeClient?.rest;
    if (rest) {
      try {
        await rest.delete(
          `/webhooks/${previous.applicationId}/${previous.token}/messages/${previous.messageId}`,
          { auth: false },
        );
        return;
      } catch (err) {
        lastError = err;
      }
    }
  }
  if (previous.message?.delete) {
    try {
      await previous.message.delete();
      return;
    } catch (err) {
      lastError = err;
    }
  }
  if (lastError && ![10008, 10015, 50027].includes(Number(lastError?.code))) {
    console.warn('[console] could not remove an old online notice: ' + (lastError?.code || lastError?.message));
  }
}

async function deleteOnlineNoticesForLink(linkId) {
  for (const [key, entry] of [...onlineNotices]) {
    if (String(entry.linkId) === String(linkId)) await deleteOnlineNoticeKey(key);
  }
}

function deleteOnlineNoticeForUser(userId, channelId) {
  return deleteOnlineNoticeKey(onlineNoticeKey(userId, channelId));
}

function rememberOnlineNotice(linkId, userId, channelId, message, interaction = null) {
  const messageId = message?.id
    || message?.message?.id
    || message?.resource?.message?.id
    || null;
  const applicationId = interaction?.applicationId
    || interaction?.client?.application?.id
    || activeClient?.application?.id
    || null;
  const token = interaction?.token || null;
  if (!message?.delete && !(messageId && applicationId && token)) return;
  const key = onlineNoticeKey(userId, channelId);
  void deleteOnlineNoticeKey(key).catch(() => {});
  onlineNotices.set(key, {
    linkId: String(linkId),
    message,
    messageId,
    applicationId,
    token,
    at: Date.now(),
  });
  while (onlineNotices.size > ONLINE_NOTICE_LIMIT) {
    const oldest = onlineNotices.keys().next().value;
    void deleteOnlineNoticeKey(oldest).catch(() => {});
  }
}

const NOTIFY_POLL_MS = 8_000;
const NOTIFY_TIMEOUT_MS = 30 * 60_000;

function formatCountdown(seconds) {
  const total = Number(seconds);
  if (!Number.isFinite(total) || total <= 0) return '';
  const whole = Math.floor(total);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;
  if (hours) return hours + 'h ' + minutes + 'm';
  if (minutes) return minutes + 'm ' + secs + 's';
  return secs + 's';
}

function cancelStartNotification(linkId) {
  const job = startNotifications.get(String(linkId));
  if (!job) return;
  if (job.timeout) clearTimeout(job.timeout);
  if (job.interval) clearInterval(job.interval);
  startNotifications.delete(String(linkId));
}

// Wake the active auto-status job immediately instead of waiting for the
// normal poll interval. Console status/ready events are the server's own
// "now online" signal, so the final notice should follow within one request.
function nudgeStartNotification(linkId) {
  const job = startNotifications.get(String(linkId));
  if (!job || typeof job.tick !== 'function') return;
  if (job.busy) {
    // Do not drop a console event that arrived while a status request was in
    // flight; run once more as soon as that request finishes.
    job.nudged = true;
    return;
  }
  job.tick().catch(() => {});
}


function queueSettledEmbed(link, status = {}, { online = false, confirmed = false, timedOut = false } = {}) {
  const address = editionAddress(displayAddress(link), { ...link, ...status });
  const failed = ['offline', 'crashed'].includes(status.status);
  const title = timedOut
    ? '⌛ Queue watch timed out'
    : online
      ? '🟢 Server is online'
      : failed
        ? '❌ Queue ended'
        : confirmed
          ? '✅ Queue confirmed — starting'
          : '🚀 Starting server';
  const description = timedOut
    ? address + ' is no longer being watched. Run `/start` again to check the queue and retry.'
    : online
      ? address + ' is online.'
      : failed
        ? address + ' went offline before it came online. Run `/start` to try again.'
        : address + ' is starting now.' + (confirmed ? ' The queue confirmation was accepted.' : '');
  return new EmbedBuilder()
    .setColor(timedOut ? 0xf59e0b : failed ? 0xef4444 : 0x10b981)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();
}

function onlineNoticeContent(userId, edition, address, left) {
  return '<@' + userId + '> server ' + edition + ' ' + address + ' is online — Join now!'
    + (left ? ' Only ⏳ ' + left + ' left.' : '');
}

const QUEUE_IDLE_GRACE_MS = 2 * 60_000;
const QUEUE_WATCH_TIMEOUT_MS = 2 * 60 * 60_000;
const WATCH_MAX_TIMEOUT_MS = QUEUE_WATCH_TIMEOUT_MS;
const CONFIRM_RETRY_MS = 10_000;
const CONFIRM_MAX_ATTEMPTS = 30;
const CONFIRM_WINDOW_MS = 45_000;

async function startStatusNotification(link, userId, action = 'start', interaction = null, initialQueue = null) {
  if (!link?.guildId || !userId || !activeClient) return null;

  // This one job owns both queue progress and the final online notice. Running
  // them together avoids two status polls every few seconds and lets a queue
  // confirmation still be reported when Auto status is off.
  cancelStartNotification(link.id);
  void deleteOnlineNoticesForLink(link.id).catch(() => {});
  const job = {
    linkId: link.id,
    userId,
    action: action === 'restart' ? 'restart' : 'start',
    interaction,
    sawOffline: false,
    queueSeen: Boolean(initialQueue),
    initialQueue: Boolean(initialQueue),
    queueResolved: false,
    queueConfirmed: false,
    confirmAttempts: 0,
    lastConfirmAt: 0,
    confirmWindowStartedAt: 0,
    confirmPreparingReset: false,
    confirmError: '',
    lastMessageKey: '',
    nudged: false,
    startedAt: Date.now(),
    timeout: null,
    interval: null,
    busy: false,
  };
  startNotifications.set(String(link.id), job);

  const address = displayAddress(link);

  const finish = async () => {
    if (startNotifications.get(String(link.id)) !== job) return false;
    startNotifications.delete(String(link.id));
    if (job.timeout) clearTimeout(job.timeout);
    if (job.interval) clearInterval(job.interval);
    return true;
  };

  const editReply = async (embed, key) => {
    if (!job.interaction || startNotifications.get(String(link.id)) !== job) return;
    if (job.lastMessageKey === key) return;
    try {
      await job.interaction.editReply({ embeds: [embed], components: [] });
      job.lastMessageKey = key;
    } catch (err) {
      const code = Number(err?.code);
      if (![10062, 40060, 10008, 10015].includes(code)) {
        console.warn('[queue] could not update the command reply: ' + (err?.code || err?.message));
      }
    }
  };

  const tryConfirm = async () => {
    const now = Date.now();
    if (job.queueConfirmed || job.confirmAttempts >= CONFIRM_MAX_ATTEMPTS) return;
    if (now - job.lastConfirmAt < CONFIRM_RETRY_MS) return;
    const latest = getGuildSettings(link.guildId);
    if (!latest.autoConfirm) return;
    job.lastConfirmAt = now;
    job.confirmAttempts += 1;
    try {
      await aternos.confirmQueue(link);
      job.queueConfirmed = true;
      job.confirmError = '';
      job.lastMessageKey = '';
      console.log('[queue] accepted the Confirm Now prompt for ' + address + '.');
    } catch (err) {
      job.confirmError = err?.message || 'Aternos rejected the confirmation.';
      console.warn('[queue] could not confirm ' + address + ': ' + (err?.code || err?.message));
    }
  };

  const tick = async () => {
    if (job.busy || startNotifications.get(String(link.id)) !== job) return;
    job.busy = true;
    try {
      const watchLimit = job.queueSeen ? QUEUE_WATCH_TIMEOUT_MS : NOTIFY_TIMEOUT_MS;
      if (Date.now() - job.startedAt > watchLimit) {
        if (job.queueSeen) await editReply(queueSettledEmbed(link, {}, { timedOut: true }), 'timeout');
        await finish();
        return;
      }
      // Auto status only needs Aternos' state and countdown. Skipping the
      // Minecraft ping removes the 3-5 second wait that delayed "Join now!".
      const status = await computeStatus(link, { ping: false }).catch(() => null);
      if (!status) return;
      if (status.errorCode === 'INVALID_SESSION') {
        if (job.queueSeen) {
          const expired = new EmbedBuilder()
            .setColor(0xef4444)
            .setTitle('❌ Aternos session expired')
            .setDescription('Run `/configure` with a fresh ATERNOS_SESSION cookie, then `/start` again.')
            .setTimestamp();
          await editReply(expired, 'session-expired');
        }
        await finish();
        return;
      }
      const latest = getGuildSettings(link.guildId);
      if (!status.online) job.sawOffline = true;

      if (status.status === 'queue') {
        job.queueSeen = true;
        job.queueResolved = false;
        if (status.queueConfirm && latest.autoConfirm) await tryConfirm();
        const after = getGuildSettings(link.guildId);
        const embed = queueStatusEmbed(link, status, after, {
          confirmed: job.queueConfirmed,
          confirmError: status.queueConfirm ? job.confirmError : '',
        });
        const key = [
          'queue',
          status.queueConfirm ? 'confirm' : 'wait',
          status.queue?.position ?? '',
          status.queue?.count ?? '',
          status.queue?.time || '',
          job.queueConfirmed ? 'accepted' : '',
          after.autoConfirm ? 'auto' : 'manual',
          job.confirmError,
        ].join('|');
        await editReply(embed, key);
        return;
      }

      if (status.online) {
        if (latest.autoStatus) {
          // /restart can report the old online state before Aternos actually
          // begins restarting. Wait for the server to leave online, with a
          // short grace period so an unusually fast restart still gets its
          // notice.
          if (job.action === 'restart' && !job.sawOffline && Date.now() - job.startedAt < 30_000) return;
          const stillCurrent = await finish();
          if (!stillCurrent) return;
          // A newer command may have installed its own watcher (for example a
          // second /restart while this job was already finishing). Do not let
          // this older job post a late notice after the newer reply.
          if (startNotifications.get(String(link.id))) return;
          const left = formatCountdown(status.countdown);
          const edition = editionEmojiMarkup(serverEdition({ ...link, ...status }));
          const content = onlineNoticeContent(job.userId, edition, address, left);
          const payload = { content, allowedMentions: { users: [job.userId] } };
          // Only the person who ran /start or /restart should see this. Remove
          // any older notice for this server first, then deliver the final
          // notice as an ephemeral follow-up and remove the command reply.
          await deleteOnlineNoticesForLink(link.id);
          if (job.interaction) {
            try {
              const notice = await job.interaction.followUp({ ...payload, flags: EPHEMERAL, fetchReply: true });
              rememberOnlineNotice(link.id, job.userId, job.interaction.channelId, notice, job.interaction);
              await job.interaction.deleteReply().catch(() => {});
              return;
            } catch (err) {
              console.warn('[console] could not send the private online notice: ' + (err?.code || err?.message));
            }
          }
          // If the interaction token has expired, a DM is still private.
          const user = activeClient?.users?.cache?.get(job.userId)
            || await activeClient?.users?.fetch(job.userId).catch(() => null);
          const dm = user ? await user.send(payload).catch(() => null) : null;
          if (dm) rememberOnlineNotice(link.id, job.userId, 'dm', dm);
          else console.warn('[console] could not deliver the online notice to ' + job.userId + '.');
          if (dm && job.interaction) await job.interaction.deleteReply().catch(() => {});
          return;
        }
        if (job.queueSeen) await editReply(queueSettledEmbed(link, status, { online: true }), 'online');
        await finish();
        return;
      }

      // A /start that lands directly in Preparing belongs to the queue
      // confirmation flow even if no queue object was present in the initial
      // status. /restart still requires an actual queue marker.
      const queueContext = job.queueSeen || job.initialQueue || job.action === 'start';
      if (!job.queueSeen && !(status.status === 'preparing' && queueContext)) {
        if (!latest.autoStatus) {
          // Keep a short window open for the queue state to appear after the
          // start request. Once the server is starting/loading, there is
          // nothing left for this job to report when Auto status is off.
          const waitingForQueue = ['offline', 'crashed', 'unknown'].includes(status.status)
            && Date.now() - job.startedAt < QUEUE_IDLE_GRACE_MS;
          if (waitingForQueue) return;
          await finish();
          return;
        }
        return;
      }

      // Aternos flips to "Preparing" when the queue reaches the front and the
      // Confirm Now prompt appears. Confirm while it is Preparing, even if the
      // queue object disappeared from lastStatus before we saw the prompt.
      if (status.status === 'preparing' && queueContext && !latest.autoConfirm) {
        await editReply(queueConfirmationEmbed(link, status, latest, { manual: true }), 'confirming|manual');
        if (!latest.autoStatus) {
          await finish();
        }
        return;
      }
      const canConfirm = status.status === 'preparing'
        && latest.autoConfirm
        && queueContext;
      if (canConfirm) {
        if (!job.confirmWindowStartedAt) job.confirmWindowStartedAt = Date.now();
        if (!job.confirmPreparingReset) {
          // The queue-front attempts may have used their budget before Aternos
          // actually entered Preparing. This is the real confirmation window.
          job.confirmPreparingReset = true;
          job.confirmAttempts = 0;
          job.lastConfirmAt = 0;
        }
        if (!job.queueConfirmed) await tryConfirm();
        const after = getGuildSettings(link.guildId);
        const elapsed = Date.now() - job.confirmWindowStartedAt;
        const retryAvailable = !job.queueConfirmed
          && after.autoConfirm
          && elapsed < CONFIRM_WINDOW_MS
          && job.confirmAttempts < CONFIRM_MAX_ATTEMPTS;
        if (job.queueConfirmed) {
          job.queueResolved = true;
          await editReply(queueConfirmationEmbed(link, status, after, { confirmed: true }), 'confirming|accepted');
          if (!after.autoStatus) {
            await finish();
            return;
          }
          return;
        }
        if (retryAvailable) {
          await editReply(queueConfirmationEmbed(link, status, after, { error: job.confirmError }), 'confirming|retry|' + job.confirmAttempts + '|' + job.confirmError);
          return;
        }
        await editReply(queueConfirmationEmbed(link, status, after, { failed: true, error: job.confirmError }), 'confirming|failed|' + job.confirmAttempts);
        if (!after.autoStatus) {
          await finish();
          return;
        }
        return;
      }

      // The queue ended. Without Auto status there is no final notice to wait
      // for, so turn the queue reply into a starting/failed result and stop.
      if (!latest.autoStatus || ['offline', 'crashed'].includes(status.status)) {
        await editReply(queueSettledEmbed(link, status, { confirmed: job.queueConfirmed }), 'settled|' + status.status + '|' + (job.queueConfirmed ? 'yes' : 'no'));
        await finish();
        return;
      }
      if (!job.queueResolved) {
        job.queueResolved = true;
        await editReply(queueSettledEmbed(link, status, { confirmed: job.queueConfirmed }), 'starting|' + (job.queueConfirmed ? 'yes' : 'no'));
      }
    } catch (err) {
      console.warn('[queue] notification check failed: ' + (err?.code || err?.message));
    } finally {
      job.busy = false;
      if (job.nudged) {
        job.nudged = false;
        if (startNotifications.get(String(link.id)) === job) {
          setTimeout(() => nudgeStartNotification(link.id), 100).unref?.();
        }
      }
    }
  };

  job.tick = tick;
  job.timeout = setTimeout(() => {
    finish().catch(() => {});
  }, WATCH_MAX_TIMEOUT_MS);
  job.timeout.unref?.();
  job.interval = setInterval(() => { tick().catch(() => {}); }, NOTIFY_POLL_MS);
  job.interval.unref?.();
  setTimeout(() => { tick().catch(() => {}); }, 2_000).unref?.();
  return job;
}

// Player names on one line each, reusing a cached square head emoji when the
// bot already has one. Nothing here uploads, so names never add emoji storage.
function playerLines(names, guildId = null, showHeads = true, link = null) {
  const unique = [...new Set(names.map((n) => cleanPlayerName(n)).filter(Boolean))].slice(0, 10);
  return unique.map((name) => {
    const head = headMarkForLink(link, name, guildId, showHeads);
    if (head === '•') return '• ' + name;
    if (!head) return name;
    return head + ' ' + name;
  });
}

// ---------------------------------------------------------------------------
// Slash commands
// ---------------------------------------------------------------------------
const commands = [
  new SlashCommandBuilder()
    .setName('configure')
    .setDescription('Set up this server with your ATERNOS_SESSION cookie and setup code')
    .addStringOption((o) => o.setName('session').setDescription('ATERNOS_SESSION value, the Cookie header, or a full cookie list').setRequired(true).setMaxLength(6000))
    .addStringOption((o) => o.setName('code').setDescription('On first setup: the 3-character code I sent you in a DM').setRequired(false).setMaxLength(12)),
  new SlashCommandBuilder().setName('switch').setDescription('Switch to another server on your linked Aternos account')
    .addStringOption((o) => o.setName('code').setDescription('On first setup: the 3-character code I sent you in a DM').setRequired(false).setMaxLength(12)),
  new SlashCommandBuilder().setName('start').setDescription('Start your linked Aternos server'),
  new SlashCommandBuilder().setName('stop').setDescription('Stop your linked Aternos server'),
  new SlashCommandBuilder().setName('restart').setDescription('Restart your linked Aternos server'),
  new SlashCommandBuilder().setName('status').setDescription('Show the real status of your linked server'),
  new SlashCommandBuilder().setName('players').setDescription('Show players currently on your server'),
  new SlashCommandBuilder().setName('settings').setDescription('Configure live chat, player heads, automatic status, and queue confirmation')
    .addStringOption((o) => o.setName('code').setDescription('On first setup: the 3-character code I sent you in a DM').setRequired(false).setMaxLength(12)),
  new SlashCommandBuilder().setName('unlink').setDescription('Remove your linked server and stored session'),
  new SlashCommandBuilder().setName('help').setDescription('Show the bot\'s commands and setup help'),
].map((command) => command.toJSON());

const PENDING_TTL = 10 * 60_000;
const PENDING_LIMIT = 128;
const LAST_REPLY_LIMIT = 2048;
const STATUS_CACHE_LIMIT = 1000;
const TOKEN_CACHE_LIMIT = 500;
const HEAD_CACHE_LIMIT = 1000;

// ---------------------------------------------------------------------------
// Console output
// ---------------------------------------------------------------------------
// Colour is used only when the terminal supports it. Set FORCE_COLOR=1 on a
// hosting panel that keeps ANSI colours, or NO_COLOR=1 to turn them off.
const ANSI = Object.freeze({
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',
});
const FORCE_COLOR = process.env.FORCE_COLOR === '1' || process.env.FORCE_COLOR === 'true';
const COLOR_ENABLED = FORCE_COLOR || (!process.env.NO_COLOR && (
  Boolean(process.stdout.isTTY) ||
  Boolean(process.env.COLORTERM)
));

function paint(text, ...codes) {
  return COLOR_ENABLED ? `${codes.join('')}${text}${ANSI.reset}` : String(text);
}

function clock() {
  return new Date().toLocaleTimeString('en-GB', { hour12: false });
}

function logInfo(message) {
  console.log(`${paint(clock(), ANSI.gray)} ${paint('INFO', ANSI.cyan)} ${message}`);
}

function logOk(message) {
  console.log(`${paint(clock(), ANSI.gray)} ${paint(' OK ', ANSI.green)} ${message}`);
}

function logWarn(message) {
  console.warn(`${paint(clock(), ANSI.gray)} ${paint('WARN', ANSI.yellow)} ${message}`);
}

function logFail(message) {
  console.error(`${paint(clock(), ANSI.gray)} ${paint('FAIL', ANSI.red)} ${message}`);
}

// The Atercord wordmark and its colour gradient.
const BANNER_WIDTH = 64;
const ESC = String.fromCharCode(27);
const GRADIENT_STOPS = [
  [45, 212, 191],
  [56, 189, 248],
  [99, 102, 241],
  [168, 85, 247],
  [236, 72, 153],
];

function gradientAt(t) {
  const scaled = Math.min(1, Math.max(0, t)) * (GRADIENT_STOPS.length - 1);
  const index = Math.min(GRADIENT_STOPS.length - 2, Math.floor(scaled));
  const local = scaled - index;
  const from = GRADIENT_STOPS[index];
  const to = GRADIENT_STOPS[index + 1];
  return [
    Math.round(from[0] + (to[0] - from[0]) * local),
    Math.round(from[1] + (to[1] - from[1]) * local),
    Math.round(from[2] + (to[2] - from[2]) * local),
  ];
}

function gradientLine(text, row = 0, rows = 1, bold = false) {
  if (!COLOR_ENABLED) return String(text);
  const chars = Array.from(String(text));
  if (!chars.length) return '';
  let result = bold ? ANSI.bold : '';
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === ' ') {
      result += ch;
      continue;
    }
    const x = chars.length > 1 ? i / (chars.length - 1) : 0;
    const y = rows > 1 ? row / (rows - 1) : 0;
    const color = gradientAt(x * 0.65 + y * 0.35);
    result += ESC + '[38;2;' + color[0] + ';' + color[1] + ';' + color[2] + 'm' + ch;
  }
  return result + ANSI.reset;
}

function centered(plainWidth, colored) {
  return ' '.repeat(Math.max(0, Math.floor((BANNER_WIDTH - plainWidth) / 2))) + colored;
}

// A 6x7 pixel wordmark. Two columns between letters keep the mark clean
// while the gradient moves diagonally across it.
const BANNER_ART = [
  ' ████   ██████  ██████  █████    █████   ████   █████   █████ ',
  '██  ██    ██    ██      ██  ██  ██      ██  ██  ██  ██  ██  ██',
  '██  ██    ██    ██      ██  ██  ██      ██  ██  ██  ██  ██  ██',
  '██████    ██    █████   █████   ██      ██  ██  █████   ██  ██',
  '██  ██    ██    ██      ██ ██   ██      ██  ██  ██ ██   ██  ██',
  '██  ██    ██    ██      ██  ██  ██      ██  ██  ██  ██  ██  ██',
  '██  ██    ██    ██████  ██  ██   █████   ████   ██  ██  █████ ',
];

function truecolor(text, rgb, bold = false) {
  if (!COLOR_ENABLED) return String(text);
  return (bold ? ANSI.bold : '') + ESC + '[38;2;' + rgb.join(';') + 'm' + text + ANSI.reset;
}

function printBanner() {
  const rule = '─'.repeat(BANNER_WIDTH);
  const caption = 'Atercord';
  const coloredCaption = truecolor(caption, [148, 163, 184], true);
  const artWidth = Math.max(...BANNER_ART.map((line) => line.length));

  console.log('');
  console.log(centered(BANNER_WIDTH, gradientLine(rule, 0, 1)));
  console.log('');
  BANNER_ART.forEach((line, row) => {
    const padded = line.padEnd(artWidth);
    console.log(centered(artWidth, gradientLine(padded, row, BANNER_ART.length)));
  });
  console.log('');
  console.log(centered(caption.length, coloredCaption));
  console.log('');
  console.log(centered(BANNER_WIDTH, gradientLine(rule, 0, 1)));
  console.log('');
}

// Discord.js normally keeps an unbounded cache for every structure it sees.
// This bot only needs guilds, the bot member, a small user window, emojis and
// channels. Everything else is deliberately uncached so idle RSS stays low on
// small hosts. The bot member is kept even when the member cache is full.
const CLIENT_OPTIONS = {
  intents: [GatewayIntentBits.Guilds],
  makeCache: Options.cacheWithLimits({
    MessageManager: 0,
    GuildMessageManager: 0,
    DMMessageManager: 0,
    PartialGroupDMMessageManager: 0,
    PresenceManager: 0,
    ReactionManager: 0,
    ReactionUserManager: 0,
    PollAnswerVoterManager: 0,
    GuildStickerManager: 0,
    GuildScheduledEventManager: 0,
    GuildInviteManager: 0,
    GuildBanManager: 0,
    StageInstanceManager: 0,
    GuildTextThreadManager: 0,
    GuildForumThreadManager: 0,
    ThreadManager: 0,
    VoiceStateManager: 0,
    AutoModerationRuleManager: 0,
    SubscriptionManager: 0,
    EntitlementManager: 0,
    GuildSoundboardSoundManager: 0,
    GuildMemberManager: {
      maxSize: 15,
      keepOverLimit: (member) => member.id === member.client.user?.id,
    },
    UserManager: {
      maxSize: 100,
      keepOverLimit: (user) => user.id === user.client.user?.id,
    },
    GuildEmojiManager: 250,
    ApplicationEmojiManager: 250,
  }),
  // No gateway compression buffer is kept in memory. Gateway traffic for this
  // bot is tiny (interactions only), so the bandwidth trade is negligible.
  ws: { compress: false },
  rest: { timeout: 15_000, retries: 2 },
  allowedMentions: { parse: [], repliedUser: false },
};

// A hard ceiling on simultaneous command/component work. Beyond this point the
// event is answered with a short "busy" message instead of creating another
// promise, timer, and Aternos queue entry. This is the difference between a
// busy bot and a bot that runs out of memory during a traffic spike.
const MAX_ACTIVE_INTERACTIONS = Math.max(32, Math.min(5000, Number(process.env.MAX_ACTIVE_INTERACTIONS) || 500));
// Also bound the number of "busy" replies being sent. During a huge burst the
// gateway can deliver far more events than we can process; letting every one
// create a REST promise would just move the memory spike into discord.js.
const MAX_BUSY_REPLIES = 50;
let activeInteractions = 0;
let busyReplies = 0;

// Gateway reconnects are normal on flaky networks. Logging every one turned a
// short outage into a wall of identical lines, so each kind is summarised at
// most once a minute with the number of events that were folded into it.
const GATEWAY_LOG_WINDOW_MS = 60_000;
let gatewayDrops = 0;
let gatewayDropLogAt = 0;
let gatewayResumes = 0;
let gatewayResumeLogAt = 0;
let gatewayErrorLogAt = 0;
let gatewayReplacedLogAt = 0;

class BotManager {
  constructor() {
    this.client = null;
    this.pending = new Map();
    this.lastReplies = new Map();
    this.pendingReplyCleanups = new WeakMap();
  }

  async start() {
    const client = new Client(CLIENT_OPTIONS);
    this.client = client;
    activeClient = client;
    this.attachHandlers(client);
    await client.login(BOT_TOKEN);
  }

  attachHandlers(client) {
    client.once('clientReady', async () => {
      logOk(`[bot] Connected as ${paint(client.user.tag, ANSI.bold)} (${client.guilds.cache.size} guilds)`);
      try {
        client.user.setPresence({ activities: [{ name: PRESENCE, type: 3 }], status: 'online' });
      } catch {}
      try { await ensureEditionEmojis(client); } catch (err) { logWarn(`[bot] edition emoji setup failed: ${err?.message || err}`); }
      try {
        migrateLegacyGuildClaims();
        mirrorGuildSessionsToOwnerDms();
        resumePersistedConsoles();
        startConsoleWatchdog();
        const liveCount = [...links.values()].filter((link) => shouldStreamLiveChat(link)).length;
        if (liveCount) logInfo('[storage] live chat resumed for ' + liveCount + ' saved server link' + (liveCount === 1 ? '' : 's') + '.');
      } catch (err) { logWarn('[storage] could not resume live chat: ' + (err?.message || err)); }
      try {
        await client.application.commands.set(commands);
        logOk(`[bot] Registered ${paint(String(commands.length), ANSI.bold)} global slash commands.`);
      } catch (err) {
        logFail(`[bot] command registration failed: ${err.message}`);
      }
      const invite = `https://discord.com/api/oauth2/authorize?client_id=${client.application.id}&permissions=${BOT_INVITE_PERMISSIONS}&scope=bot%20applications.commands`;
      logInfo(`[bot] Invite: ${paint(invite, ANSI.blue)}`);
    });

    client.on('interactionCreate', (interaction) => {
      // Autocomplete must answer immediately; it does not do any Aternos work.
      if (interaction.isAutocomplete?.()) {
        interaction.respond([]).catch(() => {});
        return;
      }

      // Shed load before allocating timers and promises. The reply is
      // ephemeral, so a spike does not leave public error messages behind.
      if (activeInteractions >= MAX_ACTIVE_INTERACTIONS) {
        if (interaction.isRepliable?.() && busyReplies < MAX_BUSY_REPLIES) {
          busyReplies += 1;
          interaction.reply({
            content: 'The bot is handling a very large number of users right now. Please try again in a few seconds.',
            flags: EPHEMERAL,
          }).catch(() => {}).finally(() => { busyReplies = Math.max(0, busyReplies - 1); });
        }
        return;
      }

      activeInteractions += 1;
      // Answer within Discord's three-second window even if the Aternos calls
      // inside the handler take longer. A second acknowledgement later comes
      // back as 40060, which defer() treats as success.
      const ackGuard = setTimeout(() => {
        if (interaction.deferred || interaction.replied) return;
        const ack = interaction.isMessageComponent?.()
          ? interaction.deferUpdate()
          : interaction.deferReply({ flags: EPHEMERAL });
        ack.catch(() => {});
      }, 1800);
      ackGuard.unref?.();
      this.handleInteraction(interaction)
        .catch((err) => console.error('[bot] interaction error:', err))
        .finally(() => {
          clearTimeout(ackGuard);
          activeInteractions = Math.max(0, activeInteractions - 1);
        });
    });
    client.on('error', (err) => logWarn('[bot] client error: ' + (err?.message || err)));
    client.on('shardError', (err) => {
      const now = Date.now();
      if (now - gatewayErrorLogAt < GATEWAY_LOG_WINDOW_MS) return;
      gatewayErrorLogAt = now;
      logWarn('[bot] shard error: ' + (err?.message || err));
    });
    client.on('shardDisconnect', (event) => {
      gatewayDrops += 1;
      const now = Date.now();
      const reason = String(event?.reason || '');
      // "Session replaced" almost always means a second process is using the
      // same bot token. Say it once instead of printing a resume storm.
      if (/session|replac|kick/i.test(reason) && now - gatewayReplacedLogAt >= 300_000) {
        gatewayReplacedLogAt = now;
        logWarn('[bot] gateway session was replaced. Check for a second copy of this bot using the same token.');
      }
      if (now - gatewayDropLogAt < GATEWAY_LOG_WINDOW_MS) return;
      const count = gatewayDrops;
      gatewayDrops = 0;
      gatewayDropLogAt = now;
      logWarn(`[bot] gateway connection dropped (${event?.code || 1006}); reconnecting${count > 1 ? ` (${count} drops this minute)` : ''}.`);
    });
    client.on('shardResume', () => {
      gatewayResumes += 1;
      const now = Date.now();
      if (now - gatewayResumeLogAt < GATEWAY_LOG_WINDOW_MS) return;
      const count = gatewayResumes;
      gatewayResumes = 0;
      gatewayResumeLogAt = now;
      logInfo(`[bot] gateway session resumed${count > 1 ? ` (${count} resumes this minute)` : ''}.`);
    });
    client.on('guildCreate', (guild) => {
      logInfo(`[bot] joined guild ${guild?.name || guild?.id || 'unknown'} (${guild?.id || '?'}).`);
      this.setupNewGuild(guild).catch((err) => logWarn('[bot] guild setup failed: ' + (err?.message || err)));
    });
    client.on('guildDelete', (guild) => {
      // An unavailable guild is a Discord outage, not a removal.
      if (guild?.available === false) return;
      logInfo(`[bot] removed from guild ${guild?.name || guild?.id || 'unknown'}.`);
      this.forgetGuild(guild?.id);
    });
  }

  async handleInteraction(interaction) {
    if (interaction.isChatInputCommand()) return this.handleCommand(interaction);
    if (interaction.isAutocomplete?.()) return interaction.respond([]).catch(() => {});
    if (interaction.isStringSelectMenu() && interaction.customId.startsWith('srv:')) return this.handleSelect(interaction);
    if (interaction.isButton() && interaction.customId.startsWith('settings:')) return this.handleSettingsButton(interaction);
    if (interaction.isChannelSelectMenu?.() && interaction.customId === 'settings:livechannel') return this.handleSettingsChannel(interaction);
    if (interaction.isButton() && interaction.customId.startsWith('copyaddr:')) return this.handleCopyAddress(interaction);
    // Menus and buttons from messages posted before a restart point at state
    // this process no longer has. Answer anyway so Discord does not leave the
    // user with "The application did not respond".
    if (interaction.isMessageComponent?.() && interaction.isRepliable?.()) {
      return this.reply(interaction, { embeds: [errorEmbed('That control is from an old session. Run `/configure` or `/switch` again.')] });
    }
  }

  async defer(interaction) {
    try {
      if (!interaction.deferred && !interaction.replied) await interaction.deferReply({ flags: EPHEMERAL });
      return true;
    } catch (err) {
      // 40060 means the acknowledgement guard already deferred it.
      if (err?.code === 40060) return true;
      if (err?.code !== 10062) {
        try {
          await interaction.deferReply({ flags: EPHEMERAL });
          return true;
        } catch (retryErr) {
          if (retryErr?.code === 40060) return true;
        }
      }
      console.warn('[bot] deferReply failed:', err.code || err.message);
      return false;
    }
  }

  replyKey(interaction) {
    return `${interaction.user?.id || 'unknown'}:${interaction.channelId || 'dm'}`;
  }

  // Ephemeral replies are per-user, so the previous one is only removed inside
  // the same channel. Older than the 15-minute token lifetime means it can no
  // longer be deleted and is simply forgotten.
  async deletePreviousReply(interaction) {
    // A final "Join now!" notice is a separate ephemeral follow-up, so it is
    // not covered by lastReplies. Drop it when the same person runs a command.
    await deleteOnlineNoticeForUser(interaction.user?.id, interaction.channelId).catch(() => {});
    const key = this.replyKey(interaction);
    const previous = this.lastReplies.get(key);
    this.lastReplies.delete(key);
    if (!previous) return;
    // The interaction token is valid for 15 minutes. Try right up to the limit
    // instead of giving up early; expired tokens are handled below.
    if (Date.now() - previous.at > 14.5 * 60_000) return;

    let webhookError = null;
    const webhookTarget = previous.original ? '@original' : (previous.messageId || '');
    if (previous.applicationId && previous.token && webhookTarget) {
      try {
        await interaction.client.rest.delete(`/webhooks/${previous.applicationId}/${previous.token}/messages/${webhookTarget}`, { auth: false });
        return;
      } catch (err) {
        webhookError = err;
        if (![10008, 10015, 50027].includes(err?.code)) {
          console.warn('[bot] could not clear previous reply via webhook:', err?.code || err?.message);
        }
      }
    }

    // A public (non-ephemeral) bot reply can still be removed through the
    // channel after its interaction token expired. Ephemeral messages return
    // 10008 here, which is harmless and deliberately ignored. @original
    // only works through the interaction webhook, never through a channel.
    const fallbackId = previous.messageId && previous.messageId !== '@original' ? previous.messageId : '';
    if (!fallbackId) return;
    try {
      const channel = interaction.channel
        || (previous.channelId && interaction.client?.channels?.fetch
          ? await interaction.client.channels.fetch(previous.channelId).catch(() => null)
          : null);
      if (channel?.messages?.delete) await channel.messages.delete(fallbackId);
    } catch (err) {
      if (!webhookError && ![10008, 10015, 50027].includes(err?.code)) {
        console.warn('[bot] could not clear previous reply via channel:', err?.code || err?.message);
      }
    }
  }

  rememberReply(interaction, message, { followup = false } = {}) {
    // editReply normally returns a Message, but some discord.js versions
    // wrap it in an interaction callback response. The initial response must
    // always be deleted through @original; only follow-ups use a message id.
    const messageId = message?.id
      || message?.message?.id
      || message?.resource?.message?.id
      || (followup ? '' : '@original');
    const applicationId = interaction?.applicationId || interaction?.client?.application?.id;
    if (!messageId || !interaction?.token || !applicationId) return;
    const key = this.replyKey(interaction);
    const previous = this.lastReplies.get(key);
    // A select menu or button updates the same message. Keep the original
    // interaction token so the next command can still delete it.
    if (!followup && previous?.original && interaction.isMessageComponent?.()) return;
    const now = Date.now();
    // Interaction tokens live for 15 minutes; anything older can no longer be
    // removed, so forget it before adding the new reply.
    for (const [name, entry] of this.lastReplies) {
      if (now - entry.at > 14.5 * 60_000) this.lastReplies.delete(name);
    }
    this.lastReplies.set(key, {
      applicationId,
      token: interaction.token,
      messageId,
      original: !followup,
      channelId: interaction.channelId || null,
      at: now,
    });
    while (this.lastReplies.size > LAST_REPLY_LIMIT) {
      this.lastReplies.delete(this.lastReplies.keys().next().value);
    }
  }

  // Reply on the interaction that was just used, then drop the previous reply
  // so one command leaves one message in the channel.
  async reply(interaction, payload) {
    // Wait for the old reply to be removed before posting the new one. The
    // cleanup starts right after defer, so commands that wait on Aternos
    // normally have nothing left to wait for here.
    const cleanup = this.pendingReplyCleanups?.get(interaction);
    if (cleanup) {
      this.pendingReplyCleanups.delete(interaction);
      await cleanup;
    }
    let message = null;
    let followup = false;
    try {
      if (interaction.deferred || interaction.replied) message = await interaction.editReply(payload);
      else message = await interaction.reply({ ...payload, flags: EPHEMERAL, fetchReply: true });
    } catch (err) {
      if (![10062, 40060].includes(err?.code)) {
        console.warn(`[bot] reply failed (${err?.code || err?.message}): ${interaction.commandName || interaction.customId || interaction.type}`);
        try {
          message = await interaction.followUp({ ...payload, flags: EPHEMERAL, fetchReply: true });
          followup = Boolean(message);
        } catch {}
      }
      if (message) this.rememberReply(interaction, message, { followup });
      return;
    }
    this.rememberReply(interaction, message);
  }

  async handleCommand(interaction) {
    if (!(await this.defer(interaction))) return;
    // Start clearing the old reply immediately, but do not block the command
    // itself. reply() waits for this promise only if it is still pending.
    const cleanup = this.deletePreviousReply(interaction).catch(() => {});
    this.pendingReplyCleanups.set(interaction, cleanup);
    try {
      const user = userProfile(interaction);
      switch (interaction.commandName) {
        case 'configure': return await this.cmdConfigure(interaction, user);
        case 'switch': return await this.cmdSwitch(interaction);
        case 'start': return await this.cmdAction(interaction, 'start');
        case 'stop': return await this.cmdAction(interaction, 'stop');
        case 'restart': return await this.cmdAction(interaction, 'restart');
        case 'status': return await this.cmdStatus(interaction);
        case 'players': return await this.cmdPlayers(interaction);
        case 'settings': return await this.cmdSettings(interaction);
        case 'unlink': return await this.cmdUnlink(interaction);
        case 'help': return await this.cmdHelp(interaction);
        default: return this.reply(interaction, { embeds: [errorEmbed('Unknown command.')] });
      }
    } catch (err) {
      console.error(`[bot] /${interaction.commandName} failed:`, err);
      return this.reply(interaction, { embeds: [errorEmbed(friendlyError(err))] });
    }
  }


  async componentUpdate(interaction, payload) {
    try {
      return interaction.deferred || interaction.replied
        ? await interaction.editReply(payload)
        : await interaction.update(payload);
    } catch (err) {
      if ([10062, 40060].includes(err?.code) && !interaction.deferred && !interaction.replied) {
        try {
          await interaction.deferUpdate();
          return await interaction.editReply(payload);
        } catch {}
      }
      throw err;
    }
  }

  async settingsError(interaction, message) {
    const embeds = [new EmbedBuilder()
      .setColor(0xf59e0b)
      .setTitle(guildBotName(interaction.guildId) + ' Settings')
      .setDescription(String(message).slice(0, 1800))];
    try {
      if (interaction.deferred || interaction.replied) return await interaction.followUp({ embeds, flags: EPHEMERAL });
      return await interaction.reply({ embeds, flags: EPHEMERAL });
    } catch {}
  }

  // Used by `/configure`, `/switch`, `/settings`, and `/unlink`.
  claimAccess(interaction, { adopt = false, allowUnverified = false, code = null } = {}) {
    if (!interaction.guildId) return { ok: true, claim: null };
    const guildId = String(interaction.guildId);
    const userId = String(interaction.user?.id || '');
    let claim = getGuildClaim(guildId);
    if (!claim) {
      // Before setup codes, an existing guild link belongs to its owner. With
      // no claim and no link, only a server manager can adopt the guild.
      const hasGuildLink = linksForGuild(guildId).length > 0;
      if (adopt && (hasGuildLink || canManageGuild(interaction))) {
        claim = ensureLegacyGuildClaim(guildId, userId);
      }
      if (!claim) {
        return {
          ok: false,
          message: 'The person who added me needs to finish setting me up for this server first. If this is an older setup, someone with Manage Server can run `/configure` or `/settings` once.',
        };
      }
    }
    if (String(claim.ownerId) !== userId) {
      return {
        ok: false,
        message: `Only <@${claim.ownerId}> can set up or change the server and settings for this Discord server.`,
      };
    }
    if (!claim.verified) {
      const supplied = String(code ?? '').trim();
      if (supplied && !allowUnverified) {
        const result = verifyGuildClaimCode(guildId, userId, supplied);
        if (!result.ok) {
          return { ok: false, claim, message: this.claimCodeError(result), codeRejected: true };
        }
        claim = result.claim || getGuildClaim(guildId);
        return { ok: true, claim };
      }
      if (!allowUnverified) {
        return {
          ok: false,
          unverified: true,
          claim,
          message: 'This server is not set up yet. Run `/configure session:<your cookie> code:<your 3-character code>`. If you lost the code, remove me and add me again.',
        };
      }
    }
    return { ok: true, claim };
  }

  // If the owner hasn't entered their setup code yet, show it only to them
  // and tell them the command to type with the `code` option.
  setupAccessReply(interaction, access, usage) {
    if (access.unverified && access.claim?.code) {
      return this.reply(interaction, {
        embeds: [new EmbedBuilder()
          .setColor(0x6366f1)
          .setTitle('Setup code needed')
          .setDescription(
            `Your code for **${interactionGuildName(interaction.guildId)}** (only you can see this):\n\n`
            + `# ${access.claim.code}\n\n`
            + `Run \`${usage}\` with the \`code\` option.`,
          )],
      });
    }
    return this.reply(interaction, { embeds: [errorEmbed(access.message)] });
  }

  claimCodeError(result) {
    if (result.reason === 'locked') {
      const minutes = Math.max(1, Math.ceil(((result.retryAt || Date.now()) - Date.now()) / 60_000));
      return `Too many wrong codes. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
    }
    if (result.reason === 'bad_code') {
      const left = Number(result.attemptsLeft) || 0;
      return `That setup code doesn't match. Check the code I sent you.${left ? ` You have ${left} tr${left === 1 ? 'y' : 'ies'} left.` : ''}`;
    }
    if (result.reason === 'not_owner') return 'This setup code belongs to the person who added me, not to you.';
    return 'I could not find the setup for this server. Remove me and add me again to start fresh.';
  }

  settingsAccess(interaction, { code = null } = {}) {
    if (!interaction.guildId) return { ok: false, message: 'Settings only work inside a Discord server.' };
    const claim = getGuildClaim(interaction.guildId);
    if (!claim && !canManageGuild(interaction)) {
      return {
        ok: false,
        message: 'Only someone who manages this server can set up ' + guildBotName(interaction.guildId) + ' settings first.',
      };
    }
    return this.claimAccess(interaction, { adopt: true, code });
  }

  async setupNewGuild(guild, client = activeClient) {
    if (!guild?.id) return null;
    if (getGuildClaim(guild.id)) return getGuildClaim(guild.id);
    const botId = String(client?.user?.id || guild.members?.me?.id || '');
    let ownerId = '';
    try {
      if (guild.fetchAuditLogs) {
        const logs = await guild.fetchAuditLogs({ type: AuditLogEvent.BotAdd, limit: 8 });
        const entries = logs?.entries;
        const list = entries instanceof Map ? [...entries.values()] : [...(entries?.values?.() || [])];
        const entry = list.find((item) => {
          const targetId = String(item?.targetId || item?.target?.id || '');
          return !targetId || targetId === botId;
        });
        ownerId = String(entry?.executorId || entry?.executor?.id || '').trim();
      }
    } catch {}
    if (!ownerId) ownerId = String(guild.ownerId || '').trim();
    if (!ownerId) return null;

    // If this person already saved a session (in DMs, or in another Discord
    // server they set up), use it for this server right away. No code needed.
    const saved = personalLinkForOwner(ownerId);
    if (saved) {
      for (const other of linksForGuild(guild.id)) {
        stopConsoleForLink(other.id);
        cancelStartNotification(other.id);
        links.delete(other.id);
        statusCache.delete(other.id);
      }
      const guildLink = {
        id: newLinkId(),
        discordId: ownerId,
        guildId: String(guild.id),
        serverAddress: saved.serverAddress,
        displayAddress: saved.displayAddress || '',
        serverCookie: saved.serverCookie || '',
        sessionCookie: saved.sessionCookie,
        software: saved.software || '',
        version: saved.version || '',
        port: saved.port || '',
        createdAt: Date.now(),
      };
      links.set(guildLink.id, guildLink);
      saveLinksFile();
      invalidateStatus(guildLink.id);
      ensureLegacyGuildClaim(guild.id, ownerId);
      const existingClaim = getGuildClaim(guild.id);
      const carried = saveGuildClaim({
        ...existingClaim,
        guildId: guild.id,
        ownerId,
        code: '',
        verified: true,
        codeDelivered: true,
        linkId: guildLink.id,
      });
      try {
        const ownerUser = await client?.users?.fetch?.(ownerId);
        if (ownerUser?.send) await ownerUser.send({ embeds: [setupCarriedDmEmbed(guild.name, ownerId)] });
      } catch {}
      syncConsolesForGuild(guild.id);
      return carried;
    }

    const code = generateSetupCode();
    let claim = createGuildClaimIfMissing({
      guildId: guild.id,
      ownerId,
      code,
      verified: false,
      codeDelivered: false,
      linkId: '',
    });
    if (!claim) return null;
    // Another concurrent guildCreate for the same guild already owns delivery.
    if (claim.code !== code) return claim;

    let dmDelivered = false;
    try {
      const owner = await client?.users?.fetch?.(ownerId);
      if (owner?.send) {
        const sent = await owner.send({ embeds: [setupDmEmbed(guild.name, ownerId, code)] });
        dmDelivered = Boolean(sent);
      }
    } catch {}
    claim = updateGuildClaim(guild.id, { codeDelivered: dmDelivered }) || claim;

    return updateGuildClaim(guild.id, { codeDelivered: dmDelivered }) || claim;
  }

  forgetGuild(guildId) {
    if (!guildId) return;
    const guildKey = String(guildId);
    const owners = new Set();
    for (const link of linksForGuild(guildKey)) {
      owners.add(String(link.discordId));
      stopConsoleForLink(link.id);
      cancelStartNotification(link.id);
      links.delete(link.id);
      statusCache.delete(link.id);
    }
    for (const ownerId of owners) {
      const activeId = userLinkIds.get(ownerId);
      if (!activeId || !links.has(activeId)) {
        const fallback = linksForUser(ownerId).find((link) => !link.guildId);
        if (fallback) userLinkIds.set(ownerId, fallback.id);
        else userLinkIds.delete(ownerId);
      }
    }
    guildClaims.delete(guildKey);
    guildSettings.delete(guildKey);
    saveLinksFile();
    saveSettingsFile();
  }

  async configureSession(interaction, user, rawSession) {
    let session;
    try { session = normalizeSession(rawSession); }
    catch (err) { return this.reply(interaction, { embeds: [errorEmbed(err.message)] }); }
    let servers;
    try { servers = await aternos.discoverServers(session); }
    catch (err) { return this.reply(interaction, { embeds: [errorEmbed(`That Aternos session could not be verified: ${friendlyError(err)}`)] }); }
    if (!servers.length) return this.reply(interaction, { embeds: [errorEmbed('No servers were found on that Aternos account. Make sure the cookie is fresh and the account owns a server.')] });
    if (servers.length === 1) return this.linkServer(interaction, user, servers[0], session);
    return this.presentServerPicker(interaction, user, servers, session);
  }

  async presentServerPicker(interaction, user, servers, session) {
    const pendingId = crypto.randomBytes(9).toString('base64url');
    const pendingServers = servers.map((s) => ({
      serverCookie: s.serverCookie || '',
      serverAddress: s.serverAddress || '',
      displayAddress: s.displayAddress || '',
      software: s.software || '',
      version: s.version || '',
      port: s.port || '',
    }));
    this.pending.set(pendingId, {
      userId: interaction.user.id,
      guildId: interaction.guildId || '',
      servers: pendingServers,
      session,
      mode: 'configure',
      expires: Date.now() + PENDING_TTL,
    });
    while (this.pending.size > PENDING_LIMIT) {
      this.pending.delete(this.pending.keys().next().value);
    }
    setTimeout(() => this.pending.delete(pendingId), PENDING_TTL).unref?.();
    const listed = servers.slice(0, 25).map((s) => editionAddress(formatAddress(s.serverAddress, s.displayAddress), s)).join('\n');
    const menu = new StringSelectMenuBuilder()
      .setCustomId(`srv:${pendingId}`)
      .setPlaceholder('Select the Aternos server to link')
      .addOptions(servers.slice(0, 25).map((s) => new StringSelectMenuOptionBuilder()
        .setLabel(formatAddress(s.serverAddress, s.displayAddress).slice(0, 100))
        .setDescription(`${s.software || 'Minecraft'} ${s.version || ''}`.replace(/\s+/g, ' ').trim().slice(0, 96) || 'Aternos server')
        .setEmoji(editionEmojiOption(s))
        .setValue(s.serverCookie || s.serverAddress)));
    return this.reply(interaction, {
      embeds: [new EmbedBuilder().setColor(0xf59e0b).setTitle('Select your server')
        .setDescription(`Found **${servers.length}** servers on this Aternos account. Choose one below.\n\n${listed}`.slice(0, 4000))],
      components: [new ActionRowBuilder().addComponents(menu)],
    });
  }

  async cmdSettings(interaction) {
    const codeOption = typeof interaction.options?.get === 'function'
      ? interaction.options.get('code')
      : null;
    const suppliedCode = typeof codeOption?.value === 'string' ? codeOption.value : '';
    const access = this.settingsAccess(interaction, { code: suppliedCode });
    if (!access.ok) {
      if (access.unverified) return this.setupAccessReply(interaction, access, '/settings code:<code>');
      return this.reply(interaction, {
        embeds: [new EmbedBuilder()
          .setColor(0xf59e0b)
          .setTitle(guildBotName(interaction.guildId) + ' Settings')
          .setDescription(access.message)],
      });
    }
    return this.reply(interaction, {
      embeds: [settingsEmbed(interaction.guildId)],
      components: settingsComponents(interaction.guildId),
    });
  }

  async handleSettingsButton(interaction) {
    const access = this.settingsAccess(interaction);
    if (!access.ok) return this.settingsError(interaction, access.message);
    const id = interaction.customId;

    if (id === 'settings:live') {
      if (!guildLiveChatAvailable(interaction.guildId)) {
        return this.settingsError(interaction, 'Live chat is not available for Bedrock servers. Switch to a Java server with `/switch` to configure it.');
      }
      return this.componentUpdate(interaction, settingsChannelPanel(interaction.guildId));
    }
    if (id === 'settings:back') {
      return this.componentUpdate(interaction, {
        embeds: [settingsEmbed(interaction.guildId)],
        components: settingsComponents(interaction.guildId),
      });
    }
    if (id === 'settings:liveoff') {
      updateGuildSettings(interaction.guildId, { liveChatChannelId: '' });
      syncConsolesForGuild(interaction.guildId);
      return this.componentUpdate(interaction, {
        embeds: [settingsEmbed(interaction.guildId)],
        components: settingsComponents(interaction.guildId),
      });
    }
    if (id === 'settings:achievements') {
      const current = getGuildSettings(interaction.guildId);
      updateGuildSettings(interaction.guildId, { chatAchievements: !current.chatAchievements });
      return this.componentUpdate(interaction, settingsChannelPanel(interaction.guildId));
    }
    if (id === 'settings:deaths') {
      const current = getGuildSettings(interaction.guildId);
      updateGuildSettings(interaction.guildId, { chatDeaths: !current.chatDeaths });
      return this.componentUpdate(interaction, settingsChannelPanel(interaction.guildId));
    }
    if (id === 'settings:joins') {
      const current = getGuildSettings(interaction.guildId);
      updateGuildSettings(interaction.guildId, { chatJoins: !current.chatJoins });
      return this.componentUpdate(interaction, settingsChannelPanel(interaction.guildId));
    }
    if (id === 'settings:heads') {
      const current = getGuildSettings(interaction.guildId);
      updateGuildSettings(interaction.guildId, { playerHeads: !current.playerHeads });
      return this.componentUpdate(interaction, {
        embeds: [settingsEmbed(interaction.guildId)],
        components: settingsComponents(interaction.guildId),
      });
    }
    if (id === 'settings:auto') {
      const current = getGuildSettings(interaction.guildId);
      updateGuildSettings(interaction.guildId, { autoStatus: !current.autoStatus });
      return this.componentUpdate(interaction, {
        embeds: [settingsEmbed(interaction.guildId)],
        components: settingsComponents(interaction.guildId),
      });
    }
    if (id === 'settings:autoconfirm') {
      const current = getGuildSettings(interaction.guildId);
      updateGuildSettings(interaction.guildId, { autoConfirm: !current.autoConfirm });
      return this.componentUpdate(interaction, {
        embeds: [settingsEmbed(interaction.guildId)],
        components: settingsComponents(interaction.guildId),
      });
    }
    return this.settingsError(interaction, 'That settings control is not recognized. Run /settings again.');
  }

  async handleSettingsChannel(interaction) {
    const access = this.settingsAccess(interaction);
    if (!access.ok) return this.settingsError(interaction, access.message);
    if (!guildLiveChatAvailable(interaction.guildId)) {
      return this.settingsError(interaction, 'Live chat is not available for Bedrock servers. Switch to a Java server with `/switch` to configure it.');
    }
    const channelId = interaction.values?.[0];
    const channel = channelId
      ? interaction.guild.channels.cache.get(channelId) || await interaction.guild.channels.fetch(channelId).catch(() => null)
      : null;
    if (!channel || ![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type)) {
      return this.settingsError(interaction, 'Choose a normal text or announcement channel.');
    }
    const me = interaction.guild.members.me;
    const permissions = me ? channel.permissionsFor(me) : null;
    if (permissions && !permissions.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages])) {
      return this.settingsError(interaction, 'I need **View Channel** and **Send Messages** in that channel before you choose it.');
    }
    updateGuildSettings(interaction.guildId, { liveChatChannelId: channel.id });
    syncConsolesForGuild(interaction.guildId);
    return this.componentUpdate(interaction, {
      embeds: [settingsEmbed(interaction.guildId)],
      components: settingsComponents(interaction.guildId),
    });
  }

  async cmdConfigure(interaction, user) {
    const access = this.claimAccess(interaction, { adopt: true, allowUnverified: true });
    if (!access.ok) {
      return this.reply(interaction, { embeds: [errorEmbed(access.message)] });
    }
    if (interaction.guildId && access.claim && !access.claim.verified) {
      // The optional `code` option lets the owner finish setup from the slash
      // command if they already saved the code from the DM.
      const codeOption = typeof interaction.options.get === 'function'
        ? interaction.options.get('code')
        : null;
      const supplied = typeof codeOption?.value === 'string' ? codeOption.value : '';
      if (!supplied) {
        return this.reply(interaction, {
          embeds: [new EmbedBuilder()
            .setColor(0x6366f1)
            .setTitle('Setup code needed')
            .setDescription(
              `Your code for **${interactionGuildName(interaction.guildId)}** (only you can see this):\n\n`
              + `# ${access.claim.code}\n\n`
              + 'Run `/configure` again with your Aternos cookie and the `code` option.',
            )],
        });
      }
      const verified = verifyGuildClaimCode(interaction.guildId, interaction.user.id, supplied);
      if (!verified.ok) {
        return this.reply(interaction, { embeds: [errorEmbed(this.claimCodeError(verified))] });
      }
    }
    const rawSession = interaction.options.getString('session', true);
    return this.configureSession(interaction, user, rawSession);
  }

  async cmdSwitch(interaction) {
    const codeOption = typeof interaction.options?.get === 'function'
      ? interaction.options.get('code')
      : null;
    const suppliedCode = typeof codeOption?.value === 'string' ? codeOption.value : '';
    const access = this.claimAccess(interaction, { adopt: true, code: suppliedCode });
    if (!access.ok) {
      if (access.unverified) return this.setupAccessReply(interaction, access, '/switch code:<code>');
      return this.reply(interaction, {
        embeds: [errorEmbed(access.message)],
      });
    }
    const link = await this.requireLink(interaction);
    if (!link) return;
    let servers;
    try { servers = await aternos.discoverServers(link.sessionCookie); }
    catch (err) {
      return this.reply(interaction, { embeds: [errorEmbed(`Your saved Aternos session could not list servers: ${friendlyError(err)}`)] });
    }

    // Switching reuses the stored session cookie, so the account is already
    // known. Keep only servers that expose the ATERNOS_SERVER id that actions
    // need; a card without an id cannot be selected safely.
    const switchable = servers.filter((s) => s.serverCookie);
    if (!switchable.length) {
      return this.reply(interaction, { embeds: [errorEmbed('No switchable servers were found on that Aternos account. Open aternos.org/servers once, then run `/switch` again.')] });
    }

    const currentAddress = canonicalAddress(link.serverAddress);
    const currentServer = switchable.find((s) =>
      (link.serverCookie && s.serverCookie === link.serverCookie)
      || (currentAddress && canonicalAddress(s.serverAddress) === currentAddress));
    const others = switchable.filter((s) => s !== currentServer);
    if (!others.length) {
      return this.reply(interaction, { embeds: [new EmbedBuilder()
        .setColor(0xf59e0b)
        .setTitle('No Other Servers')
        .setDescription(`Your Aternos account only has **${displayAddress(link)}**. Create another server on aternos.org, then run \`/switch\` again.`)] });
    }

    // A single alternative is faster to switch to without a dropdown.
    if (others.length === 1) {
      return this.linkServer(interaction, userProfile(interaction), others[0], link.sessionCookie, true);
    }

    const pendingId = crypto.randomBytes(9).toString('base64url');
    const pendingServers = others.map((s) => ({
      serverCookie: s.serverCookie || '',
      serverAddress: s.serverAddress || '',
      displayAddress: s.displayAddress || '',
      software: s.software || '',
      version: s.version || '',
      port: s.port || '',
    }));
    this.pending.set(pendingId, {
      userId: interaction.user.id,
      guildId: interaction.guildId || '',
      servers: pendingServers,
      session: link.sessionCookie,
      mode: 'switch',
      expires: Date.now() + PENDING_TTL,
    });
    while (this.pending.size > PENDING_LIMIT) {
      this.pending.delete(this.pending.keys().next().value);
    }
    setTimeout(() => this.pending.delete(pendingId), PENDING_TTL).unref?.();

    const listed = others.slice(0, 25).map((s) => editionAddress(formatAddress(s.serverAddress, s.displayAddress), s)).join('\n');
    const menu = new StringSelectMenuBuilder()
      .setCustomId(`srv:${pendingId}`)
      .setPlaceholder('Select the Aternos server to switch to')
      .addOptions(others.slice(0, 25).map((s) => new StringSelectMenuOptionBuilder()
        .setLabel(formatAddress(s.serverAddress, s.displayAddress).slice(0, 100))
        .setDescription(`${s.software || 'Minecraft'} ${s.version || ''}`.replace(/\s+/g, ' ').trim().slice(0, 96) || 'Aternos server')
        .setEmoji(editionEmojiOption(s))
        .setValue(s.serverCookie || s.serverAddress)));
    return this.reply(interaction, {
      embeds: [new EmbedBuilder().setColor(0xf59e0b).setTitle('Switch Server')
        .setDescription(`Currently using **${displayAddress(link)}**.\nFound **${others.length}** other server${others.length === 1 ? '' : 's'} on your Aternos account. Choose one below.\n\n${listed}`.slice(0, 4000))],
      components: [new ActionRowBuilder().addComponents(menu)],
    });
  }

  async linkServer(interaction, user, server, session, switched = false) {
    if (!server.serverCookie) return this.reply(interaction, { embeds: [errorEmbed('Aternos did not expose a server ID for this server. Try again from a fresh cookie.')] });
    const guildId = String(interaction.guildId || '');
    const scopedUser = { ...user, guildId };
    const { link: savedLink, replaced } = saveLink(scopedUser, server, session);
    if (guildId) {
      // Everyone in this guild shares the server set up by its owner. Old
      // links from other members stay with their owners but no longer point
      // at this guild.
      for (const other of linksForGuild(guildId)) {
        if (String(other.id) === String(savedLink.id)) continue;
        stopConsoleForLink(other.id);
        cancelStartNotification(other.id);
        invalidateStatus(other.id);
        other.guildId = '';
      }
      saveLinksFile();
      ensureLegacyGuildClaim(guildId, user.discordId);
      const existingClaim = getGuildClaim(guildId);
      saveGuildClaim({
        ...existingClaim,
        guildId,
        ownerId: user.discordId,
        linkId: savedLink.id,
        verified: true,
        codeDelivered: true,
      });
      try { mirrorGuildLinkToOwnerDm(savedLink); } catch (err) {
        logWarn('[bot] could not mirror guild session to DMs: ' + (err?.message || err));
      }
      syncConsolesForGuild(guildId);
    }
    const address = editionAddress(formatAddress(server.serverAddress, server.displayAddress), server);
    const description = guildId
      ? `${address} is now set up for this Discord server. Everyone here can use \`/start\`, \`/stop\`, \`/status\` and the other commands.${replaced ? ' Your previous server link was replaced.' : ''}`
      : switched
        ? `Commands now target ${address}.${replaced ? ' The previous server link was replaced.' : ''}`
        : `${address} is now linked to your Discord account.${replaced ? ' Your previous server link was replaced.' : ''}`;
    const embed = new EmbedBuilder()
      .setColor(0x10b981)
      .setTitle(switched ? '🔁 Server Switched' : '✅ Server Linked')
      .setDescription(description)
      .addFields(
        { name: 'Software', value: `${server.software || 'Minecraft'} ${server.version || ''}`.trim(), inline: true },
        { name: 'Commands', value: '`/start` `/stop` `/restart` `/status` `/players` `/switch` `/settings`', inline: false },
      );
    return this.reply(interaction, { embeds: [embed], components: [] });
  }

  async disablePicker(interaction) {
    try { await interaction.editReply({ components: [] }); }
    catch (err) { if (![10062, 40060].includes(err?.code)) console.warn('[bot] picker cleanup failed:', err.code || err.message); }
  }

  async handleSelect(interaction) {
    const pendingId = interaction.customId.slice(4);
    const pending = this.pending.get(pendingId);
    try { if (!interaction.deferred && !interaction.replied) await interaction.deferUpdate(); }
    catch (err) { console.warn('[bot] deferUpdate failed:', err.code || err.message); return; }
    if (!pending || pending.expires < Date.now()) return this.reply(interaction, { embeds: [errorEmbed('This selection expired. Run `/configure` or `/switch` again.')] });
    if (pending.userId !== interaction.user.id
      || String(pending.guildId || '') !== String(interaction.guildId || '')) {
      return this.reply(interaction, { embeds: [errorEmbed('This menu belongs to another user.')] });
    }
    this.pending.delete(pendingId);
    await this.disablePicker(interaction);
    const rerun = pending.mode === 'switch' ? '/switch' : '/configure';
    const server = pending.servers.find((s) => (s.serverCookie || s.serverAddress) === interaction.values[0]);
    if (!server) return this.reply(interaction, { embeds: [errorEmbed(`That server is no longer available. Run \`${rerun}\` again.`)] });
    const user = userProfile(interaction);
    try { await this.linkServer(interaction, user, server, pending.session, pending.mode === 'switch'); }
    catch (err) { await this.reply(interaction, { embeds: [errorEmbed(friendlyError(err))] }); }
  }

  async requireLink(interaction) {
    if (interaction.guildId) {
      const guildId = String(interaction.guildId);
      const bound = resolveGuildClaimLink(guildId);
      if (bound) return bound;
      const claim = getGuildClaim(guildId);
      if (claim && String(claim.ownerId) === String(interaction.user?.id || '')) {
        const title = claim.verified ? 'No Server Set Up Yet' : 'Setup Not Finished';
        const description = claim.verified
          ? 'Run `/configure session:<your cookie>` with your Aternos cookie.'
          : `Run \`/configure session:<your cookie> code:${claim.code}\` to finish setup.`;
        await this.reply(interaction, {
          embeds: [new EmbedBuilder()
            .setColor(0xf59e0b)
            .setTitle(title)
            .setDescription(description)],
        });
        return null;
      }
      await this.reply(interaction, {
        embeds: [new EmbedBuilder().setColor(0xf59e0b).setTitle('No Server Set Up Yet')
          .setDescription(claim
            ? `The person who added me hasn't set up the server for this Discord server yet. Only <@${claim.ownerId}> can do that.`
            : 'The person who added me needs to finish setting up the server for this Discord server first.')],
      });
      return null;
    }
    const link = personalLinkForOwner(interaction.user.id);
    if (!link) {
      await this.reply(interaction, {
        embeds: [new EmbedBuilder().setColor(0xf59e0b).setTitle('No Server Linked')
          .setDescription('Run `/configure session:<your ATERNOS_SESSION cookie>` first.\n\nOpen https://aternos.org/servers/ → DevTools → Application → Cookies → copy `ATERNOS_SESSION`.')],
      });
      return null;
    }
    return link;
  }


  async cmdAction(interaction, action) {
    const link = await this.requireLink(interaction);
    if (!link) return;
    const creds = { sessionCookie: link.sessionCookie, serverCookie: link.serverCookie, serverAddress: link.serverAddress };
    const result = action === 'start' ? await aternos.start(creds) : action === 'stop' ? await aternos.stop(creds) : await aternos.restart(creds);
    invalidateStatus(link.id);
    if (!result.success) return this.reply(interaction, { embeds: [errorEmbed(result.message)] });
    const settings = getGuildSettings(interaction.guildId);
    const effectiveAction = result.effectiveAction || action;
    const displayAction = result.displayAction || effectiveAction;
    const queueState = effectiveAction !== 'stop' && result.state?.status === 'queue' ? result.state : null;
    const queueHint = queueState || (effectiveAction !== 'stop' && result.state?.queue ? result.state : null);
    if (action === 'stop') {
      stopConsoleForLink(link.id);
      // Stopping is never announced; drop any pending notice for this link and
      // remove the old "Join now!" notice from a previous start.
      cancelStartNotification(link.id);
      void deleteOnlineNoticesForLink(link.id).catch(() => {});
    } else if (result.message === 'already-restarting') {
      // No new Aternos action, but move the auto-status watcher onto this
      // latest reply. Otherwise the old watcher sends "Join now!" after this
      // reply and cannot delete it, leaving two messages behind.
      startStatusNotification(link, interaction.user.id, 'start', interaction, queueHint)
        .catch((err) => console.warn('[console] start notification failed: ' + err.message));
    } else {
      // A socket opened while the server was offline can be stale. Force a
      // fresh console connection whenever a server is started or restarted.
      stopConsoleForLink(link.id);
      syncConsoleForLink(link);
      if (effectiveAction === 'restart' || result.message !== 'already-online') {
        // This job reports queue progress even when Auto status is off, and
        // clicks Confirm Now when Auto confirm is enabled.
        startStatusNotification(link, interaction.user.id, effectiveAction, interaction, queueHint)
          .catch((err) => console.warn('[console] start notification failed: ' + err.message));
      } else {
        cancelStartNotification(link.id);
      }
    }
    // The queue watcher may edit the deferred reply before this initial reply
    // lands. Clear its last-message key afterwards so the next poll restores
    // the queue embed instead of being skipped as an unchanged update.
    const refreshQueueReply = () => {
      const job = startNotifications.get(String(link.id));
      if (job) job.lastMessageKey = '';
    };
    if (queueState) {
      await this.reply(interaction, { embeds: [queueStatusEmbed(link, queueState, settings)] });
      refreshQueueReply();
      return;
    }
    const message = actionMessage(link, displayAction, { ok: true, note: result.message });
    const colors = { start: 0x10b981, stop: 0xf97316, restart: 0xf59e0b };
    const embed = new EmbedBuilder()
      .setColor(colors[displayAction] || colors.start)
      .setTitle(`${actionEmoji(displayAction)} ${message.title}`)
      .setDescription(`${editionAddress(displayAddress(link), link)} is ${message.text}`)
      .setFooter({ text: 'Use /status to follow progress.' })
      .setTimestamp();
    await this.reply(interaction, { embeds: [embed] });
    refreshQueueReply();
  }

  async cmdStatus(interaction) {
    const link = await this.requireLink(interaction);
    if (!link) return;
    // /status must never show the 45-second cache: during start/stop
    // transitions that cache was reporting the previous state.
    invalidateStatus(link.id);
    const status = await getLinkStatus(link, { force: true });
    if (status.errorCode === 'BUSY') {
      return this.reply(interaction, { embeds: [new EmbedBuilder()
        .setColor(0xf59e0b)
        .setTitle('⏳ Bot Busy')
        .setDescription('Lots of users are checking servers right now. Please try again in a few seconds.')] });
    }
    const settings = getGuildSettings(interaction.guildId);
    if (settings.playerHeads && status.online && status.players?.list?.length) {
      await prepareHeadsForLink(status.players.list.map((name) => ({ player: name })), interaction.guildId, link, HEAD_PREPARE_COMMAND_TIMEOUT_MS);
    }
    const embed = statusEmbed(link, status, interaction.guildId, settings.playerHeads);
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`copyaddr:${link.id}`).setLabel('Copy address').setEmoji('📋').setStyle(ButtonStyle.Secondary),
    );
    return this.reply(interaction, { embeds: [embed], components: [row] });
  }

  async handleCopyAddress(interaction) {
    // Acknowledge first: a click that is not answered within three seconds
    // turns the button grey and has to be looked up again.
    if (!(await this.defer(interaction))) return;
    const id = interaction.customId.slice('copyaddr:'.length);
    const link = getLink(id);
    const bound = interaction.guildId ? resolveGuildClaimLink(interaction.guildId) : null;
    const allowed = link && (String(link.discordId) === String(interaction.user.id)
      || (bound && String(bound.id) === String(link.id)));
    if (!allowed) {
      return this.reply(interaction, { content: 'That server is not linked to your account.' });
    }
    await this.deletePreviousReply(interaction);
    // Fenced code blocks get a copy button in Discord. Give the host and port
    // their own block so they can be copied separately, which is what the
    // Minecraft server screen asks for.
    const host = displayAddress(link);
    const port = serverAddressPort(link);
    const content = [
      `${editionEmojiMarkup(serverEdition(link))} **Server address**`,
      '```',
      host,
      '```',
      '**Port**',
      '```',
      String(port),
      '```',
    ].join('\n');
    return this.reply(interaction, { content });
  }

  async cmdPlayers(interaction) {
    const link = await this.requireLink(interaction);
    if (!link) return;
    invalidateStatus(link.id);
    const status = await getLinkStatus(link, { force: true });
    if (status.errorCode === 'BUSY') {
      return this.reply(interaction, { embeds: [new EmbedBuilder()
        .setColor(0xf59e0b)
        .setTitle('⏳ Bot Busy')
        .setDescription('Lots of users are checking servers right now. Please try again in a few seconds.')] });
    }
    const transition = {
      starting: { color: 0xf59e0b, title: '⏳ Server is Starting', text: 'currently booting up. Players can join after the world finishes loading.' },
      preparing: { color: 0xf59e0b, title: '⏳ Server is Preparing', text: 'currently preparing to start. Give it a moment, then check again.' },
      loading: { color: 0xf59e0b, title: '⏳ Server is Loading', text: 'currently loading the world. Players can join once loading finishes.' },
      queue: { color: 0xf59e0b, title: '⏳ Server is in Queue', text: 'waiting for an Aternos slot. It will start automatically.' },
      stopping: { color: 0xf97316, title: '🟠 Server is Stopping', text: 'currently shutting down and saving world data.' },
      saving: { color: 0xf97316, title: '🟠 Server is Saving', text: 'currently saving world data before shutting down.' },
      restarting: { color: 0xf59e0b, title: '🔄 Server is Restarting', text: 'currently restarting. Check again in a moment.' },
      crashed: { color: 0xef4444, title: '💥 Server Crashed', text: 'crashed. Use /start to recover it.' },
    }[status.status];
    if (!status.online && transition) {
      const addr = editionAddress(displayAddress(link), { ...link, ...status });
      return this.reply(interaction, { embeds: [new EmbedBuilder()
        .setColor(transition.color)
        .setTitle(transition.title)
        .setDescription(`**${addr}** is ${transition.text}`)] });
    }
    if (!status.online) {
      const unknown = status.status === 'unknown';
      return this.reply(interaction, { embeds: [new EmbedBuilder()
        .setColor(unknown ? 0xf59e0b : 0xef4444)
        .setTitle(unknown ? 'Status Unknown' : 'Server Offline')
        .setDescription(unknown
          ? `${editionAddress(displayAddress(link), { ...link, ...status })} could not be verified right now. This is **not** a confirmed offline state; try again shortly.`
          : `${editionAddress(displayAddress(link), { ...link, ...status })} is not online right now (${status.rawStatus || status.label}).`)] });
    }
    const list = status.players?.list || [];
    const settings = getGuildSettings(interaction.guildId);
    if (settings.playerHeads && list.length) {
      await prepareHeadsForLink(list.map((name) => ({ player: name })), interaction.guildId, link, HEAD_PREPARE_COMMAND_TIMEOUT_MS);
    }
    const embed = new EmbedBuilder()
      .setColor(0x10b981)
      .setTitle('👥 Players')
      .setDescription(`${editionAddress(displayAddress(link), { ...link, ...status })}\n\n${list.length ? playerLines(list, interaction.guildId, settings.playerHeads, link).join('\n').slice(0, 3300) : 'No player names were returned by the server.'}`)
      .addFields({ name: 'Count', value: `\`${status.players?.online || 0}/${status.players?.max || 20}\``, inline: true })
      .setFooter({ text: `Checked ${new Date(status.checkedAt || Date.now()).toLocaleTimeString('en-US')}` })
      .setTimestamp();
    return this.reply(interaction, { embeds: [embed] });
  }

  async cmdUnlink(interaction) {
    const userId = String(interaction.user.id);
    if (interaction.guildId) {
      const guildId = String(interaction.guildId);
      const claim = getGuildClaim(guildId);
      if (claim && String(claim.ownerId) !== userId) {
        return this.reply(interaction, {
          embeds: [errorEmbed(`Only <@${claim.ownerId}> can remove the server set up for this Discord server.`)],
        });
      }
      const bound = resolveGuildClaimLink(guildId);
      if (!bound) {
        return this.reply(interaction, {
          embeds: [errorEmbed('No server is set up for this Discord server right now.')],
        });
      }
      removeLink(userId, guildId);
      // The owner's DM copy of this same server was saved automatically, so
      // remove it too when they unlink the guild server.
      const dmMirror = linksForUser(userId).find((link) => (
        !link.guildId && canonicalAddress(link.serverAddress) === canonicalAddress(bound.serverAddress)
      ));
      if (dmMirror) {
        stopConsoleForLink(dmMirror.id);
        cancelStartNotification(dmMirror.id);
        links.delete(dmMirror.id);
        statusCache.delete(dmMirror.id);
        if (userLinkIds.get(userId) === dmMirror.id) {
          const fallback = linksForUser(userId).find((link) => !link.guildId);
          if (fallback) userLinkIds.set(userId, fallback.id);
          else userLinkIds.delete(userId);
        }
        saveLinksFile();
      }
      return this.reply(interaction, {
        embeds: [new EmbedBuilder()
          .setColor(0x10b981)
          .setTitle('Server Removed')
          .setDescription('The server for this Discord server was removed, and its stored Aternos cookie was deleted. Anyone here can no longer start it until you set up a server again with `/configure`.')],
      });
    }
    const personal = linksForUser(userId).filter((link) => !link.guildId);
    if (!personal.length) {
      return this.reply(interaction, {
        embeds: [errorEmbed('You do not have a personal server linked in DMs. To remove a server set up for a Discord server, run `/unlink` inside that server.')],
      });
    }
    removeLink(userId, '');
    return this.reply(interaction, {
      embeds: [new EmbedBuilder()
        .setColor(0x10b981)
        .setTitle('Unlinked')
        .setDescription('Your personal server link and stored Aternos session have been deleted from this bot. Servers set up in Discord servers were not touched.')],
    });
  }

  helpEmbed(inDm, botName) {
    const embed = new EmbedBuilder()
      .setColor(0x6366f1)
      .setTitle(`${botName} Help`)
      .setDescription(inDm
        ? 'Control your Aternos server right here in DMs.'
        : 'Control this Discord server\'s shared Aternos server.');
    if (inDm) {
      embed.addFields(
        { name: 'Commands', value: '`/configure` connect your account\n`/start` `/stop` `/restart` control the server\n`/status` `/players` live status and players\n`/switch` `/unlink` change or remove the server' },
        { name: 'Good to know', value: 'No setup code is needed in DMs. Sessions from servers you set up are saved here too.' },
        { name: 'Cookie', value: 'Copy `ATERNOS_SESSION` from https://aternos.org/servers/ → DevTools → Application → Cookies.' },
      );
    } else {
      embed.addFields(
        { name: 'Commands', value: '`/start` `/stop` `/restart` control the server\n`/status` `/players` live status and players\n`/configure` `/switch` `/settings` `/unlink` setup and settings' },
        { name: 'Who can use it', value: 'Everyone can use the control and info commands. Only the person who added me can set up the server and change its settings.' },
        { name: 'Cookie', value: 'Copy `ATERNOS_SESSION` from https://aternos.org/servers/ → DevTools → Application → Cookies. The first setup uses the code I sent you in a DM.' },
      );
    }
    return embed.setFooter({ text: 'Found a bug or have an idea? Open an issue on GitHub.' });
  }

  helpComponents() {
    return [new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('GitHub')
        .setStyle(ButtonStyle.Link)
        .setURL('https://github.com/RiFiT3/Atercord-Discord-Bot'),
      new ButtonBuilder()
        .setLabel('Report an issue')
        .setStyle(ButtonStyle.Link)
        .setURL('https://github.com/RiFiT3/Atercord-Discord-Bot/issues'),
    )];
  }

  async cmdHelp(interaction) {
    let botName = interaction.guild?.members?.me?.displayName
      || interaction.client?.user?.displayName
      || interaction.client?.user?.username
      || '';
    // The bounded member cache can evict the bot member on very large guilds.
    // Fetch it once in that case so /help still uses this server's nickname.
    if (!botName && interaction.guild?.members?.fetchMe) {
      const me = await interaction.guild.members.fetchMe().catch(() => null);
      botName = me?.displayName || '';
    }
    botName ||= 'Atercord';
    return this.reply(interaction, {
      embeds: [this.helpEmbed(!interaction.guildId, botName)],
      components: this.helpComponents(),
    });
  }
}

// ---------------------------------------------------------------------------
// Single-instance guard
// ---------------------------------------------------------------------------
// Two copies of the bot with one token fight over the Discord gateway session
// and over the same Aternos console, which produces a reconnect storm. Stop the
// second copy on the same disk before it starts any sockets. Hosts that really
// run several replicas can set ALLOW_MULTIPLE_INSTANCES=1.
const INSTANCE_LOCK_FILE = process.env.INSTANCE_LOCK_FILE || path.join(process.cwd(), 'atercord-instance.lock');

function currentHost() {
  return process.env.HOSTNAME || process.env.COMPUTERNAME || 'localhost';
}

function readInstanceLock() {
  try {
    const parsed = JSON.parse(fs.readFileSync(INSTANCE_LOCK_FILE, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function instanceLockOwnerIsAlive(lock) {
  const pid = Number(lock?.pid);
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) return false;
  // A lock left by another container on a shared volume is stale even if the
  // same PID happens to exist here.
  if (lock.host && lock.host !== currentHost()) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === 'EPERM';
  }
}

function acquireInstanceLock() {
  if (process.env.ALLOW_MULTIPLE_INSTANCES === '1') return { ok: true, bypassed: true };
  const existing = readInstanceLock();
  if (instanceLockOwnerIsAlive(existing)) return { ok: false, pid: Number(existing.pid) };
  try {
    fs.writeFileSync(INSTANCE_LOCK_FILE, JSON.stringify({
      pid: process.pid,
      host: currentHost(),
      startedAt: new Date().toISOString(),
    }), { mode: 0o600 });
  } catch {}
  return { ok: true };
}

async function acquireInstanceLockWithWait(timeoutMs = 20_000) {
  const first = acquireInstanceLock();
  if (first.ok) return first;
  logWarn(`[bot] another instance (pid ${first.pid}) still holds the instance lock; waiting up to ${Math.round(timeoutMs / 1000)}s.`);
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    const retry = acquireInstanceLock();
    if (retry.ok) return retry;
  }
  return first;
}

function releaseInstanceLock() {
  const existing = readInstanceLock();
  if (Number(existing?.pid) !== process.pid) return;
  try { fs.rmSync(INSTANCE_LOCK_FILE, { force: true }); } catch {}
}

// ---------------------------------------------------------------------------
// Tiny web server for free hosts that require an open port / health check
// ---------------------------------------------------------------------------
function startHealthServer() {
  const server = http.createServer((req, res) => {
    if (req.url === '/health' || req.url === '/healthz') {
      const memory = process.memoryUsage();
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({
        ok: true,
        bot: 'atercord-discord-public',
        uptime: process.uptime(),
        memory: {
          rssMb: Math.round(memory.rss / 1048576),
          heapUsedMb: Math.round(memory.heapUsed / 1048576),
        },
        load: {
          activeInteractions,
          maxInteractions: MAX_ACTIVE_INTERACTIONS,
          aternosActive: activeAternosRequests,
          aternosQueued: aternosWaiters.length,
          headQueue: headEmojiQueueDepth,
          busyReplies,
        },
        consoles: {
          streams: consoleStreams.size,
          open: [...consoleStreams.values()].filter((state) => state.ws?.readyState === 1).length,
          paused: [...consoleCooldowns.values()].filter((until) => until > Date.now()).length,
        },
      }));
      return;
    }
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Atercord public bot is running.\n');
  });
  server.on('error', (err) => {
    logWarn(`[health] could not listen on port ${PORT}: ${err.code || err.message}`);
  });
  server.listen(PORT, '0.0.0.0', () => logInfo(`[health] listening on 0.0.0.0:${PORT}`));
  return server;
}

async function main() {
  printBanner();

  if (!BOT_TOKEN) {
    logFail('No Discord bot token configured.');
    logInfo('Paste it inside the box at the top of bot.js, or set BOT_TOKEN');
    logInfo('in your hosting panel. DISCORD_TOKEN and DISCORD_BOT_TOKEN also work.');
    logInfo('Then start the bot again.');
    process.exitCode = 1;
    return;
  }

  const lock = await acquireInstanceLockWithWait();
  if (!lock.ok) {
    logFail(`[bot] another Atercord instance (pid ${lock.pid}) is already running; exiting.`);
    logInfo('[bot] Stop the other process, or set ALLOW_MULTIPLE_INSTANCES=1 if two copies are intentional.');
    process.exitCode = 1;
    return;
  }
  process.once('exit', releaseInstanceLock);

  startHealthServer();
  const bot = new BotManager();
  const shutdown = async (signal) => {
    logWarn(`[bot] ${signal} received; shutting down.`);
    stopAllConsoles();
    for (const linkId of [...startNotifications.keys()]) cancelStartNotification(linkId);
    try { bot.client?.destroy(); } catch {}
    releaseInstanceLock();
    process.exit(0);
  };
  process.once('SIGINT', () => { shutdown('SIGINT'); });
  process.once('SIGTERM', () => { shutdown('SIGTERM'); });
  process.on('unhandledRejection', (err) => logFail(`[bot] unhandled rejection: ${err?.message || err}`));
  process.on('uncaughtException', (err) => logFail(`[bot] uncaught exception: ${err?.message || err}`));

  try {
    await bot.start();
  } catch (err) {
    logFail(`[bot] failed to start: ${err.message}`);
    try { bot.client?.destroy(); } catch {}
    releaseInstanceLock();
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) main();

export {
  AternosError, aternos, canonicalAddress, cleanMotd, cleanPlayerName, cleanVersion,
  copyAddress, displayAddress, editionAddress, extractAjaxToken, extractLastStatus, formatAddress,
  formatCountdown, formatMotd, getActiveLink, getGuildSettings, getLinkStatus, main, mapStatus,
  normalizeServerCookie, normalizeSession, onlineNoticeContent, parseConsoleEvent, parsePlayerChat, parseServerCards,
  pingMinecraftServer, removeLink, saveLink, serverEdition, statusEmbed, stripMinecraftFormatting,
  updateGuildSettings,
};
