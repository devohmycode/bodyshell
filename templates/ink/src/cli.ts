#!/usr/bin/env node
// The command. Ink's colours (chalk) read their depth when they load, so the depth this app follows
// (NO_COLOR, COLORTERM, TERM) is set first, and the app is loaded after it.

import { colorDepth, forceColorLevel } from './terminal.js';

process.env['FORCE_COLOR'] = forceColorLevel(colorDepth(process.env).depth);

const { main } = await import('./main.js');
await main();
