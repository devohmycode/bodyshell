// English messages: the source of every key. `fr.ts` must provide the same keys.
// Syntax: {name} is a value; "one | many" picks a form by count ({n} is the count); write {'@'} or {'|'} for
// those characters.

export default {
  common: {
    close: 'Close',
    // @bodyshell:if agents
    copy: 'Copy',
    copied: 'Copied',
    // @bodyshell:end
    // @bodyshell:if controls
    confirm: 'Confirm',
    cancel: 'Cancel',
    // @bodyshell:end
  },
  pages: {
    home: 'Home',
    // @bodyshell:if files
    files: 'Files',
    // @bodyshell:end
    // @bodyshell:if gallery
    components: 'Components',
    // @bodyshell:end
    settings: 'Settings',
    // New page names above (create-bodyshell new page).
  },
  nav: {
    label: 'Pages',
  },
  // @bodyshell:if desktop
  window: {
    minimize: 'Minimize',
    maximize: 'Maximize or restore',
  },
  // @bodyshell:end
  language: {
    title: 'Language',
    system: 'System',
  },
  home: {
    changeBanner: 'Change the banner',
    adjustAppearance: 'Adjust the appearance',
    sample: 'Appearance settings stay in this browser.',
    localDisk: 'Local disk',
    used: '{percent} used',
  },
  settings: {
    intro: 'An appearance interface: dark theme, blurred overlay, adjustable grain and filters. Choices are kept in this browser.',
    categories: 'Categories',
    sections: {
      general: 'General',
      appearance: 'User interface appearance',
      shortcuts: 'Shortcuts',
      about: 'About',
    },
    example: 'This category is an example. Put your application\'s settings here.',
  },
  appearance: {
    withValue: '{label}: {value}',
    theme: 'Theme',
    themes: {
      dark: 'Dark',
      light: 'Light',
      system: 'System',
    },
    font: 'Interface font',
    systemFont: 'System',
    fontsListed: '{n} installed font in the list | {n} installed fonts in the list',
    fontsHint: 'Add the fonts installed on this device to the list',
    listFonts: 'List fonts',
    fontsDenied: 'Access to the installed fonts was denied.',
    icons: 'Icon theme',
    iconThemes: {
      default: 'Default',
      outline: 'Outline',
      filled: 'Filled',
    },
    folders: 'Folders',
    folderIcons: 'Folder icons',
    files: 'Files',
    fileIcons: 'File icons',
    banner: 'Home page media banner',
    viewHome: 'View home',
    showBanner: 'Show the banner',
    effects: 'Visual effects',
    resetEffects: 'Reset the visual effects',
    enableEffects: 'Turn on visual effects',
    sameSettings: 'Use the same settings on every page',
    sameSettingsShort: 'Same settings on every page',
    pauseOverlay: 'Pause the background video when the app is idle',
    pauseOverlayShort: 'Pause the background video',
    pauseBanner: 'Pause the banner video when the app is idle',
    pauseBannerShort: 'Pause the banner video',
    // @bodyshell:if agents
    promptFrost: 'Frost on the prompt input',
    promptFrostShort: 'Frost the prompt input',
    // @bodyshell:end
    pageToCustomize: 'Page to customize',
    overlayBlur: 'Overlay blur',
    overlayOpacity: 'Overlay opacity',
    mediaContrast: 'Media contrast',
    mediaBrightness: 'Media brightness',
    overlayNoise: 'Overlay noise',
    noiseScale: 'Noise scale',
    overlayBackground: 'Overlay background',
    nextBackground: 'Next background',
    blendMode: 'Blend mode',
    blendTarget: 'Blend target',
    blendInterface: 'Interface',
    blendBackground: 'Background',
    tint: 'Tint',
    customTint: 'Custom tint',
    style: 'Style settings',
    resetStyle: 'Reset the style',
    brightness: 'Brightness',
    contrast: 'Contrast',
    dialogBlur: 'Dialog backdrop blur',
    dialogBlurShort: 'Dialog blur',
    driveMeter: 'Show the disk space meter',
    driveStyle: 'Disk space meter style',
    driveStyleShort: 'Meter style',
    driveStyles: {
      linearVertical: 'Linear (vertical)',
      linearHorizontal: 'Linear (horizontal)',
      circular: 'Circular',
    },
  },
  blend: {
    'normal': 'Normal',
    'darken': 'Darken',
    'multiply': 'Multiply',
    'color-burn': 'Color burn',
    'lighten': 'Lighten',
    'screen': 'Screen',
    'color-dodge': 'Color dodge',
    'plus-lighter': 'Plus lighter',
    'overlay': 'Overlay',
    'soft-light': 'Soft light',
    'hard-light': 'Hard light',
    'difference': 'Difference',
    'exclusion': 'Exclusion',
    'color': 'Color',
    'luminosity': 'Luminosity',
  },
  media: {
    manager: 'Background manager',
    feedsBanner: 'The chosen background feeds the banner.',
    feedsOverlay: 'The chosen background feeds the overlay.',
    import: 'Import an image or a video',
    names: {
      brume: 'Mist',
      lueur: 'Glow',
      braise: 'Ember',
      foret: 'Forest',
      aquarelle: 'Watercolor',
    },
    errors: {
      notMedia: 'Choose an image or a video.',
      videoTooBig: 'The video is over 8 MB. Choose a shorter clip.',
      imageTooBig: 'The image is over 1.8 MB. Choose a smaller file.',
    },
  },
  // @bodyshell:if controls
  controls: {
    breadcrumb: {
      label: 'Breadcrumb',
      showHidden: 'Show hidden levels',
    },
    pagination: {
      label: 'Pagination',
      previous: 'Previous page',
      next: 'Next page',
    },
    spinner: {
      label: 'Loading',
    },
    stepper: {
      announce: 'Step {current} of {total}',
    },
    combo: {
      placeholder: 'Search…',
      empty: 'No results',
      showChoices: 'Show choices',
    },
    commandPalette: {
      title: 'Command palette',
      placeholder: 'Search for a command…',
      empty: 'No command matches.',
    },
    table: {
      empty: 'No data',
    },
    list: {
      empty: 'No items',
    },
    number: {
      decrease: 'Decrease',
      increase: 'Increase',
    },
    pin: {
      character: '{label}, character {index} of {length}',
    },
    tags: {
      remove: 'Remove {tag}',
    },
    rating: {
      value: '{step} of {max}',
    },
    colorPicker: {
      hues: {
        red: 'red',
        orange: 'orange',
        yellow: 'yellow',
        green: 'green',
        cyan: 'cyan',
        blue: 'blue',
        purple: 'purple',
        pink: 'pink',
      },
      area: 'Saturation and brightness',
      areaValue: 'Saturation {saturation}%, brightness {brightness}%',
      hue: 'Hue',
      opacity: 'Opacity',
      field: 'Colour in hexadecimal or as rgb()',
      presets: 'Suggested colours',
    },
    panels: {
      resize: 'Resize the panels',
      resizeOf: 'Resize {name}',
      hint: 'Drag, or use the arrow keys. Enter or double-click: fold the panel, or bring back its first size.',
    },
    dropzone: {
      prompt: 'Drop files here, or choose them',
      release: 'Release to add the files',
    },
    uploads: {
      list: 'Uploads',
      queued: 'Waiting',
      sending: 'Uploading: {percent}',
      done: 'Uploaded',
      failed: 'Failed',
      failedBecause: 'Failed: {reason}',
      canceled: 'Cancelled',
      refusedType: 'This type of file is not accepted',
      refusedSize: 'Over {max}',
      refusedCount: 'No more than {max} file | No more than {max} files',
      cancel: 'Cancel {name}',
      retry: 'Retry {name}',
      remove: 'Remove {name}',
    },
    calendar: {
      previousMonth: 'Previous month',
      nextMonth: 'Next month',
      today: '{date}, today',
    },
    datePicker: {
      placeholder: 'Pick a date',
      rangePlaceholder: 'Pick a period',
      clear: 'Clear',
      presets: 'Presets',
      preset: {
        today: 'Today',
        yesterday: 'Yesterday',
        last7Days: 'Last 7 days',
        last30Days: 'Last 30 days',
        thisWeek: 'This week',
        thisMonth: 'This month',
        lastMonth: 'Last month',
        thisYear: 'This year',
      },
    },
    miniCalendar: {
      label: 'Day',
      previous: 'Previous days',
      next: 'Next days',
    },
    sortable: {
      handle: 'Move {name}',
      instructions: 'Press Space to lift it, the arrows to move it, Space again to drop it, Escape to put it back.',
      lifted: '{name} lifted, at place {position} of {total}.',
      moved: '{name}: place {position} of {total}.',
      movedIn: '{name}: {column}, place {position} of {total}.',
      dropped: '{name} dropped at place {position} of {total}.',
      droppedIn: '{name} dropped in {column}, at place {position} of {total}.',
      canceled: '{name} put back where it was.',
    },
    notifications: {
      title: 'Notifications',
      open: 'Notifications | Notifications, {n} unread | Notifications, {n} unread',
      markAllRead: 'Mark all as read',
      markRead: 'Mark as read',
      markUnread: 'Mark as unread',
      remove: 'Remove {title}',
      unread: 'unread',
      empty: 'No notifications',
    },
  },
  // @bodyshell:end
  // @bodyshell:if editor
  editor: {
    toolbar: 'Formatting',
    content: 'Text',
    bold: 'Bold',
    italic: 'Italic',
    strike: 'Strikethrough',
    code: 'Code',
    heading1: 'Heading 1',
    heading2: 'Heading 2',
    heading3: 'Heading 3',
    bulletList: 'Bulleted list',
    orderedList: 'Numbered list',
    blockquote: 'Quote',
    codeBlock: 'Code block',
    link: 'Link',
    linkUrl: 'Link address',
    linkApply: 'Apply',
    linkRemove: 'Remove the link',
    undo: 'Undo',
    redo: 'Redo',
  },
  // @bodyshell:end
  // @bodyshell:if media
  player: {
    transport: {
      play: 'Play',
      pause: 'Pause',
      stepBack: 'Step back',
      stepForward: 'Step forward',
      position: 'Position',
      rate: 'Playback speed',
      rateValue: '{rate}×',
      loopStart: 'Start the loop here (A)',
      loopEnd: 'End the loop here (B)',
      clearLoop: 'Clear the loop',
      loop: 'Loop from {start} to {end}',
    },
    shortcuts: {
      title: 'Keyboard shortcuts',
      playPause: 'Play or pause',
      back10: 'Back 10 seconds',
      forward10: 'Forward 10 seconds',
      stepBack: 'Step back',
      stepForward: 'Step forward',
      back1: 'Back 1 second',
      forward1: 'Forward 1 second',
      start: 'Go to the start',
      end: 'Go to the end',
      jump: 'Go to {percent}%',
      jumpRange: 'Go to a tenth of the length',
      loopStart: 'Start the loop here',
      loopEnd: 'End the loop here',
      clearLoop: 'Clear the loop',
      slower: 'Slower',
      faster: 'Faster',
      mute: 'Mute or unmute',
      fullscreen: 'Full screen',
      help: 'Show the shortcuts',
    },
    keys: {
      space: 'Space',
      shift: 'Shift',
      home: 'Home',
      end: 'End',
    },
  },
  // @bodyshell:end
  // @bodyshell:if agents
  agents: {
    writing: 'Writing…',
    thought: {
      working: 'Thinking',
      done: 'Done thinking',
      doneFor: 'Thought for {duration}',
    },
    lines: {
      added: '{n} line added | {n} lines added',
      removed: '{n} line removed | {n} lines removed',
      addedLine: 'Added:',
      removedLine: 'Removed:',
    },
    attachments: {
      label: 'Attachments',
      uploading: 'Uploading: {percent}',
      remove: 'Remove {name}',
    },
    chat: {
      typing: 'Typing',
    },
    checkpoint: {
      label: 'Checkpoint',
      restore: 'Restore',
      restoring: 'Restoring…',
    },
    context: {
      label: 'Context {percent} full',
      title: 'Context',
      usedOf: '{used} of {limit}',
      free: 'Free',
      compact: 'Compact',
      compacting: 'Compacting…',
    },
    fileTree: {
      label: 'Changed files',
      changes: {
        added: 'new',
        modified: 'modified',
        deleted: 'deleted',
      },
    },
    messageActions: {
      label: 'Message actions',
      retry: 'Ask again',
      helpful: 'Helpful answer',
      unhelpful: 'Unhelpful answer',
    },
    branches: {
      position: 'Version {current} of {count}',
      previous: 'Previous version',
      next: 'Next version',
    },
    queue: {
      title: '{n} message queued | {n} messages queued',
      attachments: '{n} attachment | {n} attachments',
      sendNow: 'Send now',
      edit: 'Edit in the prompt',
      remove: 'Remove from the queue',
    },
    scroller: {
      label: 'Conversation',
      latest: 'Go to the latest message',
    },
    model: {
      label: 'Model',
      effort: 'Reasoning effort',
      search: 'Search for a model',
      empty: 'No model matches.',
    },
    prompt: {
      placeholder: 'Write a message…',
      label: 'Message',
      add: 'Add',
      stop: 'Stop',
      send: 'Send',
    },
    question: {
      answered: 'Answer:',
      other: 'Another answer',
      skip: 'Skip',
      submit: 'Answer',
    },
    sources: {
      count: '{n} source | {n} sources',
    },
    stack: {
      calls: '{n} call | {n} calls',
    },
    suggestions: {
      label: 'Suggestions',
    },
    terminal: {
      title: 'Terminal',
      running: 'Running',
      exitCode: 'Exit code {code}',
      clear: 'Clear',
    },
    tests: {
      states: {
        passed: 'Passed',
        failed: 'Failed',
        skipped: 'Skipped',
        running: 'Running',
      },
      counts: {
        passed: '{count} passed',
        failed: '{count} failed',
        skipped: '{count} skipped',
        running: '{count} running',
      },
      summary: 'Test results: {list}',
      score: '{passed} of {total}',
    },
    todo: {
      title: 'Plan',
      count: '{done} of {total}',
      states: {
        'pending': 'to do',
        'in-progress': 'in progress',
        'completed': 'done',
        'cancelled': 'cancelled',
      },
    },
    approval: {
      details: 'Show details',
      risk: {
        low: 'Low risk',
        medium: 'Medium risk',
        high: 'High risk',
      },
      allowed: 'Allowed',
      denied: 'Denied',
      deny: 'Deny',
      always: 'Always allow',
      once: 'Allow once',
    },
    tool: {
      arguments: 'Arguments',
      result: 'Result',
      retry: 'Retry',
      states: {
        running: 'Running',
        success: 'Succeeded',
        error: 'Failed',
        cancelled: 'Cancelled',
      },
    },
  },
  // @bodyshell:end
  // @bodyshell:if usage
  usage: {
    quota: {
      unit: 'message',
      units: 'messages',
      left: '{count} {unit} left | {count} {units} left',
      used: '{used} of {limit} used',
      meter: '{units} used',
      backIn: 'Back in {time}',
    },
    bar: {
      pace: 'Expected pace: {percent}',
      resets: 'Resets in {time}',
    },
    card: {
      caption: 'used',
      trends: {
        up: 'Rising',
        down: 'Falling',
        steady: 'Stable',
      },
    },
  },
  // @bodyshell:end
  // @bodyshell:if files
  files: {
    back: 'Back (Alt+Left)',
    forward: 'Forward (Alt+Right)',
    up: 'Parent folder (Alt+Up)',
    refresh: 'Refresh (F5)',
    path: 'Folder path',
    editPath: 'Type a path (Ctrl+L)',
    filter: 'Filter (Ctrl+F)',
    tiles: 'Show as tiles',
    hidden: 'Show hidden items',
    preview: 'Show the preview pane',
    places: 'Places',
    drives: 'Drives',
    columns: {
      name: 'Name',
      modified: 'Modified',
      kind: 'Kind',
      size: 'Size',
    },
    empty: 'This folder is empty.',
    noMatch: 'Nothing here matches the filter.',
    open: 'Open',
    copyPath: 'Copy path',
    copied: 'Copied',
    showInSystem: 'Show in the file manager',
    place: {
      home: 'Home',
      desktop: 'Desktop',
      documents: 'Documents',
      downloads: 'Downloads',
      pictures: 'Pictures',
      music: 'Music',
      videos: 'Videos',
      picked: 'Picked folder',
    },
    kind: {
      folder: 'Folder',
      image: 'Image',
      video: 'Video',
      audio: 'Audio',
      archive: 'Archive',
      code: 'Source code',
      text: 'Text',
      document: 'Document',
      spreadsheet: 'Spreadsheet',
      presentation: 'Presentation',
      pdf: 'PDF document',
      program: 'Program',
      other: 'File',
    },
    fileOf: '{ext} file',
    size: {
      b: '{n} B',
      kb: '{n} KB',
      mb: '{n} MB',
      gb: '{n} GB',
      tb: '{n} TB',
    },
    items: '{n} item | {n} items',
    filtered: '{shown} shown of {total}',
    fact: {
      contents: 'Contents',
      location: 'Location',
      kind: 'Kind',
      size: 'Size',
      modified: 'Modified',
    },
    error: {
      missing: 'No folder at "{subject}".',
      denied: 'You are not allowed to open "{subject}".',
      unknown: 'Something went wrong with "{subject}".',
    },
    driveFree: '{free} free of {total}',
    pick: {
      title: 'Browse a folder',
      body: 'Choose a folder on this device to browse it here. Its files stay on the device.',
      action: 'Choose a folder',
      another: 'Another folder…',
    },
    unsupported: {
      title: 'Folders cannot be browsed here',
      body: 'Browsing folders needs the desktop app, or a Chromium-based browser such as Chrome or Edge.',
    },
  },
  // @bodyshell:end
  // @bodyshell:if gallery
  gallery: {
    lead: 'The template\'s components, in the current theme. Each one is a file in {folder}, named to the right of its title.',
    familiesLabel: 'Component families',
    families: {
      controls: 'Controls',
      fields: 'Fields',
      display: 'Display',
      navigation: 'Navigation',
      overlays: 'Overlays',
      // @bodyshell:if agents
      agents: 'AI and agents',
      // @bodyshell:end
      // @bodyshell:if usage
      usage: 'Providers and quotas',
      // @bodyshell:end
      // @bodyshell:if media
      media: 'Media',
      // @bodyshell:end
    },
  },
  // @bodyshell:end
  // New pages' and components' texts above (create-bodyshell new).
}
