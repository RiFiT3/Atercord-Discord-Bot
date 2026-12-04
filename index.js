// Generic entry point for hosts that always start index.js.
// The actual bot lives in bot.js; running that file directly still works too.
import { main } from './bot.js';

await main();
