// Every text of the interface in English, the reference: fr.ts must have the same keys (the compiler checks it, and
// test/i18n.test.tsx checks that each key is used and that both languages hold the same placeholders).
// `{name}` in a text is filled by t('key', { name: … }).

export const en = {
  // The shell
  'shell.pages': 'Pages',
  'shell.tooSmall': 'The terminal is too small ({size} at least)',
  'shell.notTty': '{app} needs an interactive terminal.',
  'shell.saveFailed': 'The settings could not be saved: {reason}',

  'page.home': 'Home',
  // @bodyshell:if agents
  'page.agent': 'Agent',
  // @bodyshell:end
  // @bodyshell:if gallery
  'page.components': 'Components',
  // @bodyshell:end
  'page.appearance': 'Appearance',
  'page.about': 'About',

  'mode.dark': 'dark',
  'mode.light': 'light',
  'language.en': 'English',
  'language.fr': 'Français',
  'depth.truecolor': 'truecolor',
  'depth.256': '256 colours',
  'depth.16': '16 colours',
  'depth.none': 'no colour',

  // Key names and what they do, for the status bar and the help
  'key.enter': 'Enter',
  'key.space': 'Space',
  'key.esc': 'Esc',
  'key.tab': 'Tab',
  'key.shiftTab': 'Shift+Tab',
  'key.ctrlB': 'Ctrl+B',
  'key.ctrlC': 'Ctrl+C',
  'key.pages': 'PgUp PgDn',
  'key.digits': '1 {ellipsis} 9',
  'key.mouse': 'Mouse',
  'hint.move': 'move',
  'hint.open': 'open',
  'hint.focus': 'focus',
  'hint.pane': 'pane',
  'hint.help': 'help',
  'hint.quit': 'quit',
  'hint.change': 'change',
  'hint.choose': 'choose',
  'hint.back': 'back',
  'hint.scroll': 'scroll',
  'hint.tick': 'tick',
  'hint.typing': 'type to edit',
  'hint.submit': 'submit',
  'hint.switch': 'switch',
  'hint.press': 'press',
  'hint.confirm': 'confirm',
  'hint.cancel': 'cancel',
  'hint.close': 'close',
  'hint.startStop': 'start or stop',

  'help.title': 'Keys',
  'help.move': 'move in a list or between settings',
  'help.change': 'change the value of a setting',
  'help.open': 'open the page, press the button, tick the box',
  'help.focus': 'move the focus between the pane and the content, then between the controls',
  'help.digits': 'open the page with this number in the pane',
  'help.scroll': 'scroll the page',
  'help.pane': 'fold or unfold the navigation pane',
  'help.back': 'close the dialog or the help; otherwise go back to the pane',
  'help.help': 'this help',
  'help.quit': 'quit (q only when no field has the focus)',
  'help.mouse': 'a click opens a page or presses a control; the wheel scrolls',

  // Home
  'home.title': 'Welcome to Bodyshell',
  'home.intro': 'A terminal starting point: a header, a navigation pane, a status bar with the shortcuts, themes and languages.',
  'home.shellTitle': 'App shell',
  'home.shellBody': 'Header, pane, status bar, three pages.',
  'home.themeTitle': 'Adjustable theme',
  'home.themeBody': 'Light or dark, colour fallbacks, English and French.',
  'home.settingsTitle': 'Kept settings',
  'home.settingsBody': 'settings.toml in your configuration folder, read at each launch.',
  'home.start': 'Getting started',
  'home.step1': 'Rename the app (README, "Renaming the app").',
  'home.step2': 'Add your pages next to the three of the template.',

  // Appearance
  'appearance.theme': 'Theme',
  'appearance.themeHint': "Light or dark colours; System follows the terminal's own background.",
  'appearance.language': 'Language',
  'appearance.languageHint': 'System follows the language of the device (LANG). Texts change at once.',
  'appearance.symbols': 'Symbols',
  'appearance.symbolsHint': 'ASCII draws boxes with + - | and checks with [x], for terminals without Unicode.',
  'appearance.symbolsForced': 'ASCII for now: BODYSHELL_ASCII=1 or a terminal without UTF-8 asks for it.',
  'appearance.colors': 'Colours',
  'appearance.colorsHint': 'NO_COLOR turns colours off; a 256- or 16-colour terminal gets the nearest colours.',
  'appearance.depthFrom': '{depth} (from {source})',
  'appearance.depthDefault': "{depth} (the terminal's own)",
  'appearance.fileHint': 'BODYSHELL_CONFIG_DIR points the app at another folder.',
  'appearance.restore': 'Restore the defaults',
  'appearance.restored': 'Theme and symbols are back to their defaults.',
  'choice.system': 'System',
  'choice.dark': 'Dark',
  'choice.light': 'Light',
  'choice.unicode': 'Unicode',
  'choice.ascii': 'ASCII',
  'settings.file': 'Settings file',

  // About
  'about.tagline': 'A terminal app on OpenTUI and React, run by Bun.',
  'about.version': 'Version',
  'about.runtime': 'Runtime',
  'about.licence': 'Licence',
  'about.licenceText': 'MIT (LICENSE); the libraries keep their own (THIRD_PARTY_NOTICES.md).',
  'about.template': 'Template',
  'about.templateText': 'opentui, from create-bodyshell',
  // @bodyshell:if agents

  // The Agent page
  'agent.placeholder': 'Write a message',
  'agent.waiting': 'Waiting for your answer{ellipsis}',
  'key.ctrlJ': 'Ctrl+J',
  'key.end': 'End',
  'hint.send': 'send',
  'hint.newLine': 'new line',
  'hint.stop': 'stop',
  'hint.conversation': 'conversation',
  'hint.composer': 'composer',
  'hint.fold': 'fold',
  'hint.latest': 'latest',
  'hint.answer': 'answer',
  'hint.once': 'once',
  'hint.always': 'always',
  'hint.deny': 'deny',
  // @bodyshell:end
  // @bodyshell:if component:agent-model

  // The agent components
  'agent.moreLine': '{ellipsis} 1 more line',
  'agent.moreLines': '{ellipsis} {count} more lines',
  'agent.seconds': '{n} s',
  // @bodyshell:end
  // @bodyshell:if component:approval
  'agent.allowTitle': 'Allow {tool}?',
  'agent.riskLow': 'low risk',
  'agent.riskMedium': 'medium risk',
  'agent.riskHigh': 'high risk',
  'agent.allowOnce': 'Allow once',
  'agent.allowAlways': 'Always allow',
  'agent.deny': 'Deny',
  // @bodyshell:end
  // @bodyshell:if component:conversation
  'agent.new': 'new',
  // @bodyshell:end
  // @bodyshell:if component:message
  'agent.you': 'You',
  'agent.assistant': 'Assistant',
  'agent.stoppedNote': 'Stopped.',
  'agent.errorNote': 'Error: {message}',
  // @bodyshell:end
  // @bodyshell:if component:plan
  'agent.plan': 'Plan {done}/{total}',
  // @bodyshell:end
  // @bodyshell:if component:reasoning
  'agent.thinking': 'Thinking{ellipsis} {seconds} s',
  'agent.thought': 'Thought for {seconds} s',
  // @bodyshell:end
  // @bodyshell:if component:status-line
  'agent.context': '{used} / {limit} ({percent}%)',
  'agent.ready': 'ready',
  'agent.thinkingState': 'thinking{ellipsis}',
  'agent.writing': 'writing{ellipsis}',
  'agent.runningTool': 'running a tool{ellipsis}',
  'agent.waitingApproval': 'waiting for approval',
  'agent.stopped': 'stopped',
  'agent.error': 'error',
  // @bodyshell:end
  // @bodyshell:if component:tool-call
  'agent.allowedOnce': 'allowed once',
  'agent.alwaysAllowed': 'always allowed',
  'agent.denied': 'denied',
  // @bodyshell:end
  // @bodyshell:if gallery

  // The Components page
  'gallery.intro': 'The nine base components, live. Tab goes from one to the next.',
  'gallery.lists': 'Lists',
  'gallery.inputs': 'Inputs',
  'gallery.feedback': 'Feedback',
  'gallery.list': 'Selectable list',
  'gallery.inbox': 'Inbox',
  'gallery.today': 'Today',
  'gallery.upcoming': 'Upcoming',
  'gallery.someday': 'Someday',
  'gallery.archive': 'Archive',
  'gallery.opened': 'Opened: {item}',
  'gallery.table': 'Table',
  'gallery.name': 'Name',
  'gallery.size': 'Size',
  'gallery.status': 'Status',
  'gallery.kilobytes': '{n} KB',
  'gallery.synced': 'Synced',
  'gallery.pending': 'Pending',
  'gallery.failed': 'Failed',
  'gallery.field': 'Text field',
  'gallery.fieldPlaceholder': 'Type your name',
  'gallery.hello': 'Hello, {name}!',
  'gallery.checkbox': 'Checkbox',
  'gallery.checkLabel': 'Send me the release notes',
  'gallery.progress': 'Progress bar',
  'gallery.progressHint': '{keys} changes the value.',
  'gallery.spinner': 'Spinner',
  'gallery.working': 'Working',
  'gallery.stopped': 'Stopped; {key} starts it again.',
  'gallery.notification': 'Notification',
  'gallery.notify': 'Show a notification',
  'gallery.notified': 'Saved. This notice goes away by itself.',
  'gallery.dialog': 'Dialog',
  'gallery.delete': 'Delete the draft',
  'gallery.deleteTitle': 'Delete the draft?',
  'gallery.deleteBody': 'The draft goes for good; this cannot be undone.',
  'gallery.deleteConfirm': 'Delete',
  'gallery.cancel': 'Cancel',
  'gallery.deleted': 'Draft deleted.',
  'gallery.kept': 'The draft is kept.',
  // @bodyshell:end
} satisfies Record<string, string>;

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;
