// Every text in French, with the keys of en.ts.

import type { Messages } from './en.js';

export const fr: Messages = {
  'app.title': 'Node Kit',
  'app.quit': 'Quitter',
  'base.footer': 'Fait avec soin',
  // @bodyshell:if component:badge
  'badge.count': '{count} nouveaux',
  // @bodyshell:end
  // @bodyshell:if component:tag-row
  'tag.remove': "Retirer le libellé de l'étiquette",
  'tag.empty': 'Aucune étiquette',
  // @bodyshell:end
};
