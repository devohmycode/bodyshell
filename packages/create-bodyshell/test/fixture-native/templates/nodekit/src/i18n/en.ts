// Every text in English, the reference.

export const en = {
  // The app
  'app.title': 'Node Kit',
  'app.quit': 'Quit',

  // What every screen shows
  'base.footer': 'Made with care',
  // @bodyshell:if component:badge
  'badge.count': '{count} new',
  // @bodyshell:end
  // @bodyshell:if component:tag-row

  // The row of tags
  'tag.remove': "Remove the tag's label",
  'tag.empty': 'No tag',
  // @bodyshell:end
} satisfies Record<string, string>;

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;
