// An OpenTUI app as one starts it by hand on its core, before any item of the registry is added.

import { createCliRenderer, TextRenderable } from '@opentui/core';

const renderer = await createCliRenderer({ exitOnCtrlC: true });
renderer.root.add(new TextRenderable(renderer, { id: 'title', content: 'native-app' }));
