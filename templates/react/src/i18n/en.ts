// English messages: the reference. A message is a string, or a function when it
// holds a value. fr.ts must give the same messages (its type is this object's).
// `ui` holds what the components of components/ui say: each one takes these
// texts in its `labels` property.

/** A time in seconds as a status line writes it: "4 s", "1 min 15 s". */
export function formatSeconds(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
}

const plural = (count: number) => (count === 1 ? "" : "s");
const percent = (value: number): string => `${value}%`;
// @bodyshell:if agents
const copy = { copy: "Copy", copied: "Copied" };
// @bodyshell:end
// @bodyshell:if controls
const calendar = {
  previousMonth: "Previous month",
  nextMonth: "Next month",
  today: (date: string) => `${date}, today`,
};
// @bodyshell:end

export const en = {
  pages: {
    home: "Home",
    // @bodyshell:if gallery
    components: "Components",
    // @bodyshell:end
    // @bodyshell:if files
    files: "Files",
    // @bodyshell:end
    settings: "Settings",
    // New page names above (create-bodyshell new page).
  },
  modes: {
    system: "System",
    light: "Light",
    dark: "Dark",
  },
  sidebar: {
    pages: "Pages",
    mode: "Mode",
    modeIs: (mode: string) => `Mode: ${mode}`,
    width: "Sidebar width",
    widthHint: "Drag, or use the arrow keys. Enter or double-click: the default width.",
    open: "Open the sidebar",
    show: (shortcut: string) => `Show the sidebar (${shortcut})`,
    hide: (shortcut: string) => `Hide the sidebar (${shortcut})`,
    close: "Close the sidebar",
  },
  notFound: {
    text: "This page does not exist.",
    back: "Back to the home page",
  },
  home: {
    intro:
      "A starting point for a React app: colour tokens in OKLCH, light and dark themes, ready-made components and appearance settings kept in this browser.",
    appearance: "Appearance",
    adjust: "Adjust the appearance",
    // @bodyshell:if gallery
    components: "Components",
    componentsBefore: "Buttons, fields, menus, dialogs, colour picker: each one lives in",
    componentsAfter: "and can be copied as is.",
    seeComponents: "See the components",
    // @bodyshell:end
    chart: "Series colours",
    chartHint: "Seven colours for charts, which every theme provides with its palette.",
  },
  themes: {
    builtin: "Bodyshell (built-in)",
    light: "Light theme",
    dark: "Dark theme",
    preview: (label: string) => `Preview: ${label}`,
    hint: "One theme for light mode, one for dark mode. In this browser.",
    seeDark: (count: number) => `See the ${count} dark themes`,
    seeLight: (count: number) => `See the ${count} light themes`,
  },
  settings: {
    title: "Settings",
    menu: "Settings categories",
    category: "Category",
    categories: {
      general: "General",
      appearance: "Appearance",
      shortcuts: "Shortcuts",
      about: "About",
    },
    toggleSidebar: "Show or hide the sidebar",
    closeOverlay: "Close a dialog or a menu",
    escape: "Esc",
    application: "Application",
    version: "Version",
    interface: "Interface",
  },
  language: {
    label: "Language",
    hint: "System follows the language of the device. In this browser.",
    system: "System",
  },
  appearance: {
    mode: "Mode",
    modeHint: "System follows the light or dark appearance of the device.",
    font: "Font",
    fontHint:
      "Atkinson Hyperlegible tells apart characters that look alike (0 and O, l, 1 and I), in text as in code. In this browser.",
    systemFont: "System font",
    material: "Window background",
    materialHint:
      "Mica tints the window with the desktop wallpaper and turns plain when the window goes to the background. Acrylic shows, blurred, what lies behind the window: text may then stand out less. In this app.",
    materials: {
      none: "Plain",
      mica: "Mica",
      acrylic: "Acrylic",
    },
    tint: "Tint",
    tintHint:
      "One colour over the whole window, sidebar included: its opacity sets what the material shows through. By default, the theme's background. In this app.",
    themeTint: "The theme's",
    resetTint: "Back to the theme's",
  },
  effects: {
    title: "Visual effects",
    enable: "Show a veil over the page",
    hint: "A light, blurred colour or image, with grain. The veil does not get in the way of the pointer. In this browser.",
    frost: "Frost the prompt input",
    frostHint: "Ice grows from the corners of the field where a prompt is written, behind its text. In this browser.",
    blur: "Blur",
    opacity: "Strength",
    contrast: "Contrast",
    brightness: "Brightness",
    grain: "Grain",
    grainScale: "Grain size",
    blend: "Blend",
    colour: "Colour",
    image: "Use an image",
    reset: "Reset",
    blends: {
      "normal": "Normal",
      "multiply": "Multiply",
      "screen": "Screen",
      "overlay": "Overlay",
      "soft-light": "Soft light",
      "difference": "Difference",
    },
  },
  // @bodyshell:if files
  files: {
    back: "Back (Alt+Left)",
    forward: "Forward (Alt+Right)",
    up: "Parent folder (Alt+Up)",
    refresh: "Refresh (F5)",
    path: "Folder path",
    editPath: "Type a path (Ctrl+L)",
    filter: "Filter (Ctrl+F)",
    tiles: "Show as tiles",
    hidden: "Show hidden items",
    preview: "Show the preview pane",
    places: "Places",
    drives: "Drives",
    columns: {
      name: "Name",
      modified: "Modified",
      kind: "Kind",
      size: "Size",
    },
    empty: "This folder is empty.",
    noMatch: "Nothing here matches the filter.",
    open: "Open",
    copyPath: "Copy path",
    copied: "Copied",
    showInSystem: "Show in the file manager",
    dismiss: "Close",
    place: {
      home: "Home",
      desktop: "Desktop",
      documents: "Documents",
      downloads: "Downloads",
      pictures: "Pictures",
      music: "Music",
      videos: "Videos",
      picked: "Picked folder",
    },
    kind: {
      folder: "Folder",
      image: "Image",
      video: "Video",
      audio: "Audio",
      archive: "Archive",
      code: "Source code",
      text: "Text",
      document: "Document",
      spreadsheet: "Spreadsheet",
      presentation: "Presentation",
      pdf: "PDF document",
      program: "Program",
      other: "File",
    },
    fileOf: (extension: string) => `${extension} file`,
    size: {
      b: (n: string) => `${n} B`,
      kb: (n: string) => `${n} KB`,
      mb: (n: string) => `${n} MB`,
      gb: (n: string) => `${n} GB`,
      tb: (n: string) => `${n} TB`,
    },
    items: (count: number) => `${count} item${plural(count)}`,
    filtered: (shown: number, total: string) => `${shown} shown of ${total}`,
    fact: {
      contents: "Contents",
      location: "Location",
      kind: "Kind",
      size: "Size",
      modified: "Modified",
    },
    error: {
      missing: (subject: string) => `Cannot find "${subject}".`,
      denied: (subject: string) => `You are not allowed to open "${subject}".`,
      unknown: (subject: string) => `Something went wrong with "${subject}".`,
      failed: "Something went wrong.",
    },
    driveFree: (free: string, total: string) => `${free} free of ${total}`,
    pick: {
      title: "Browse a folder",
      body: "Choose a folder on this device to browse it here. Its files stay on the device.",
      action: "Choose a folder",
      another: "Another folder…",
    },
    unsupported: {
      title: "Folders cannot be browsed here",
      body: "Browsing folders needs the desktop app, or a Chromium-based browser such as Chrome or Edge.",
    },
  },
  // @bodyshell:end
  // @bodyshell:if gallery
  gallery: {
    leadBefore: "The components of",
    leadAfter: ", in the current theme.",
    families: "Component families",
    // @bodyshell:if controls
    interface: "Interface",
    // @bodyshell:end
    // @bodyshell:if agents
    agents: "AI and agents",
    // @bodyshell:end
    // @bodyshell:if usage
    usage: "Providers and quotas",
    // @bodyshell:end
    // @bodyshell:if media
    media: "Media",
    // @bodyshell:end
    // @bodyshell:if generate
    generate: "Generation",
    // @bodyshell:end
  },
  // @bodyshell:end
  // New pages' texts above (create-bodyshell new page).
  ui: {
    colorPicker: {
      hues: {
        red: "red",
        orange: "orange",
        yellow: "yellow",
        green: "green",
        cyan: "cyan",
        blue: "blue",
        purple: "purple",
        pink: "pink",
      },
      area: "Saturation and brightness",
      areaValue: (saturation: number, brightness: number) =>
        `Saturation ${percent(saturation)}, brightness ${percent(brightness)}`,
      hue: "Hue",
      opacity: "Opacity",
      field: "Colour in hexadecimal or as rgb()",
      presets: "Suggested colours",
    },
    resizable: {
      resize: (panel?: string) => (panel === undefined ? "Resize the panels" : `Resize ${panel}`),
      hint: "Drag, or use the arrow keys. Enter or double-click: fold the panel, or bring back its first size.",
    },
    // @bodyshell:if controls
    dialog: { close: "Close" },
    confirm: { cancel: "Cancel", close: "Close" },
    spinner: { loading: "Loading" },
    field: { optional: "(optional)" },
    number: { decrease: "Decrease", increase: "Increase" },
    pin: {
      character: (label: string, index: number, length: number) =>
        `${label}, character ${index} of ${length}`,
    },
    tags: { remove: (tag: string) => `Remove ${tag}` },
    rating: { value: (step: number, max: number) => `${step} of ${max}` },
    combo: { placeholder: "Search…", empty: "No results", showChoices: "Show choices" },
    breadcrumb: { label: "Breadcrumb", showHidden: "Show hidden levels" },
    pagination: {
      label: "Pagination",
      previous: "Previous page",
      next: "Next page",
      page: (page: number) => `Page ${page}`,
    },
    stepper: { announce: (current: number, total: number) => `Step ${current} of ${total}` },
    sheet: { close: "Close" },
    commandPalette: {
      title: "Command palette",
      placeholder: "Search for a command…",
      empty: "No command matches.",
    },
    table: { empty: "No data" },
    list: { empty: "No items" },
    toast: { close: "Close" },
    notifications: {
      title: "Notifications",
      open: (unread: number) => (unread === 0 ? "Notifications" : `Notifications, ${unread} unread`),
      markAllRead: "Mark all as read",
      markRead: "Mark as read",
      markUnread: "Mark as unread",
      remove: (title: string) => `Remove ${title}`,
      unread: "unread",
      empty: "No notifications",
    },
    calendar,
    datePicker: {
      ...calendar,
      placeholder: "Pick a date",
      rangePlaceholder: "Pick a period",
      clear: "Clear",
      presets: "Presets",
      preset: {
        today: "Today",
        yesterday: "Yesterday",
        last7Days: "Last 7 days",
        last30Days: "Last 30 days",
        thisWeek: "This week",
        thisMonth: "This month",
        lastMonth: "Last month",
        thisYear: "This year",
      },
    },
    miniCalendar: {
      label: "Day",
      previous: "Previous days",
      next: "Next days",
      today: calendar.today,
    },
    sortable: {
      handle: (name: string) => `Move ${name}`,
      instructions: "Press Space to lift it, the arrows to move it, Space again to drop it, Escape to put it back.",
      lifted: (name: string, position: number, total: number) => `${name} lifted, at place ${position} of ${total}.`,
      moved: (name: string, position: number, total: number, column?: string) =>
        column === undefined ? `${name}: place ${position} of ${total}.` : `${name}: ${column}, place ${position} of ${total}.`,
      dropped: (name: string, position: number, total: number, column?: string) =>
        column === undefined
          ? `${name} dropped at place ${position} of ${total}.`
          : `${name} dropped in ${column}, at place ${position} of ${total}.`,
      canceled: (name: string) => `${name} put back where it was.`,
    },
    dropzone: {
      prompt: "Drop files here, or choose them",
      release: "Release to add the files",
    },
    uploads: {
      list: "Uploads",
      queued: "Waiting",
      sending: (value: number) => `Uploading: ${percent(value)}`,
      done: "Uploaded",
      failed: (reason?: string) => (reason === undefined ? "Failed" : `Failed: ${reason}`),
      canceled: "Cancelled",
      refusedType: "This type of file is not accepted",
      refusedSize: (max: string) => `Over ${max}`,
      refusedCount: (max: number) => `No more than ${max} file${plural(max)}`,
      cancel: (name: string) => `Cancel ${name}`,
      retry: (name: string) => `Retry ${name}`,
      remove: (name: string) => `Remove ${name}`,
    },
    // @bodyshell:end
    // @bodyshell:if editor
    richText: {
      toolbar: "Formatting",
      content: "Text",
      bold: "Bold",
      italic: "Italic",
      strike: "Strikethrough",
      code: "Code",
      heading1: "Heading 1",
      heading2: "Heading 2",
      heading3: "Heading 3",
      bulletList: "Bulleted list",
      orderedList: "Numbered list",
      blockquote: "Quote",
      codeBlock: "Code block",
      link: "Link",
      linkUrl: "Link address",
      linkApply: "Apply",
      linkRemove: "Remove the link",
      undo: "Undo",
      redo: "Redo",
    },
    // @bodyshell:end
    // @bodyshell:if media
    transport: {
      play: "Play",
      pause: "Pause",
      stepBack: "Step back",
      stepForward: "Step forward",
      position: "Position",
      rate: "Playback speed",
      rateValue: (rate: number) => `${rate}×`,
      loopStart: "Start the loop here (A)",
      loopEnd: "End the loop here (B)",
      clearLoop: "Clear the loop",
      loop: (start: string, end: string) => `Loop from ${start} to ${end}`,
    },
    shortcuts: {
      title: "Keyboard shortcuts",
      close: "Close",
      playPause: "Play or pause",
      back10: "Back 10 seconds",
      forward10: "Forward 10 seconds",
      stepBack: "Step back",
      stepForward: "Step forward",
      back1: "Back 1 second",
      forward1: "Forward 1 second",
      start: "Go to the start",
      end: "Go to the end",
      jump: (value: number) => `Go to ${percent(value)}`,
      jumpRange: "Go to a tenth of the length",
      loopStart: "Start the loop here",
      loopEnd: "End the loop here",
      clearLoop: "Clear the loop",
      slower: "Slower",
      faster: "Faster",
      mute: "Mute or unmute",
      fullscreen: "Full screen",
      help: "Show the shortcuts",
      keys: { space: "Space", shift: "Shift", home: "Home", end: "End" },
    },
    timeline: {
      timeline: "Timeline",
      clip: "clip",
      keys: "Arrows go from clip to clip, Alt and the arrows move the selection, S splits at the playhead, Q and W trim to it, Delete removes, N turns snapping on or off.",
      mute: "Mute",
      solo: "Solo",
      lock: "Lock",
      undo: "Undo",
      redo: "Redo",
      split: "Split at the playhead",
      remove: "Remove",
      snap: "Snapping",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      fit: "Show the whole timeline",
      move: "Move",
      trim: "Trim",
      cut: "Cut",
      paste: "Paste",
      clipPlace: (label: string, start: string, end: string) => `${label}, from ${start} to ${end}`,
      proposed: (label: string, change: "added" | "changed" | "removed") =>
        change === "added" ? `Proposed: add ${label}` : change === "changed" ? `Proposed: change ${label}` : `Proposed: remove ${label}`,
      done: (label: string) => `${label}: done`,
      refused: (reason: "locked" | "overlap" | "missing"): string =>
        reason === "locked" ? "Refused: the track is locked" : reason === "overlap" ? "Refused: clips would overlap" : "Nothing to edit",
      undone: (label: string) => `Undone: ${label}`,
      redone: (label: string) => `Redone: ${label}`,
      copied: (count: number) => `${count} clip${plural(count)} copied`,
    },
    // @bodyshell:end
    // @bodyshell:if generate
    generationQueue: {
      list: "Generations",
      empty: "Nothing is being generated.",
      states: {
        draft: "Draft",
        submitted: "Sent",
        queued: "Queued",
        starting: "Starting",
        running: "Running",
        finalizing: "Finalizing",
        succeeded: "Done",
        failed: "Failed",
        blocked: "Blocked",
        canceled: "Canceled",
      },
      kinds: { image: "Image", video: "Video", speech: "Speech", render: "Render" },
      queuePosition: (position: number): string => (position === 0 ? "Next in the queue" : `${position} ahead in the queue`),
      elapsed: (time: string) => time,
      elapsedOf: (time: string, expected: string) => `${time} of about ${expected}`,
      took: (time: string) => `Took ${time}`,
      cost: (amount: number, unit: string) => (unit === "credits" ? `${amount} credit${plural(amount)}` : `${amount} ${unit}`),
      progress: "Progress",
      logs: (lines: number) => `Log, ${lines} line${plural(lines)}`,
      send: "Generate",
      cancel: "Cancel",
      retry: "Retry",
      remove: "Remove",
      open: "Open the result",
      blockedHint: "Change the request to try again.",
      errors: {
        content_policy: "The provider refused the request on content grounds.",
        offline_failure: "The offline model failed, as it was asked to.",
        interrupted: "The page was reloaded before the provider answered.",
        no_adapter: "No adapter is set up for this provider.",
        no_output: "The provider gave no file.",
        no_voice: "No voice was chosen.",
        lost: "The result was lost before it was kept.",
        store_failed: "The result could not be kept.",
      },
      ended: (kind: string, state: string) => `${kind}: ${state.toLowerCase()}`,
    },
    generationComposer: {
      prompt: "Prompt",
      placeholder: "Describe what to make…",
      mode: "Mode",
      generate: "Generate",
      cost: (amount: number, unit: string, rate: number, seconds: number | null, count: number) => {
        const total = unit === "credits" ? `${amount} credit${plural(amount)}` : `${amount} ${unit}`;
        const detail = [seconds === null ? null : `${rate} × ${seconds} s`, count > 1 ? `× ${count}` : null].filter((part) => part !== null);
        return detail.length === 0 ? total : `${total} (${detail.join(" ")})`;
      },
      issues: {
        model: "Choose a model.",
        unavailable: "This model is unavailable.",
        paid: "This model needs a paid plan.",
        empty: "Write a prompt.",
        "too-long": "The prompt is too long for this model.",
        balance: "Not enough credits left for this request.",
      },
      length: (count: number, max: number) => `${count} / ${max}`,
      improve: "Improve the prompt",
      improving: "Improving the prompt",
      before: "Before",
      after: "After",
      accept: "Use it",
      discard: "Keep mine",
      undo: "Undo the improvement",
      blocked: "Refused by moderation:",
      adjusted: (settings: string) => `Adjusted for this model: ${settings}.`,
      shortcut: "Ctrl+Enter generates.",
    },
    modelPicker: {
      model: "Model",
      modes: {
        "text-to-image": "Text to image",
        "image-to-image": "Image to image",
        "text-to-video": "Text to video",
        "image-to-video": "Image to video",
        "text-to-speech": "Text to speech",
      },
      status: { deprecated: "Deprecated", unavailable: "Unavailable", paid: "Paid plan" },
      upTo: (seconds: number) => `up to ${seconds} s`,
      price: (amount: number, unit: string, per: "output" | "second") =>
        `${unit === "credits" ? `${amount} credit${plural(amount)}` : `${amount} ${unit}`} ${per === "second" ? "a second" : "an output"}`,
    },
    generationParams: {
      params: "Parameters",
      settings: {
        aspectRatio: "Aspect ratio",
        resolution: "Resolution",
        duration: "Duration",
        count: "Outputs",
        seed: "Seed",
        fps: "Frame rate",
        camera: "Camera move",
        styles: "Styles",
      },
      untaken: (setting: string, model: string) => `${model} does not take this setting: ${setting.toLowerCase()}.`,
      valueUntaken: (model: string) => `Not with ${model}`,
      seconds: (seconds: number) => `${seconds} s`,
      outputs: (count: number) => `×${count}`,
      fps: (fps: number) => `${fps} fps`,
      randomSeed: "Random seed",
      seed: (seed: number) => `Seed ${seed}`,
      lockSeed: "Keep this seed",
      rollSeed: "Another seed",
    },
    cameraPresets: {
      camera: "Camera move",
      none: "None",
      moves: {
        static: "Static",
        pan: "Pan",
        tracking: "Tracking",
        "dolly-in": "Dolly in",
        "dolly-out": "Dolly out",
        crane: "Crane",
        orbit: "Orbit",
        pov: "Point of view",
      },
      intensity: "Intensity",
    },
    stylePresets: {
      styles: "Styles",
      add: "Add a style",
      empty: "No style yet.",
      weight: (style: string) => `Weight of ${style}`,
      remove: (style: string) => `Remove ${style}`,
    },
    referenceSlots: {
      references: "References",
      mode: "Reference mode",
      modes: { text: "Text", images: "Images", ingredients: "Ingredients" },
      textHint: "The prompt alone guides the generation.",
      roles: { start: "Start frame", end: "End frame", character: "Character", style: "Style", subject: "Subject" },
      empty: "Drop an image, or choose one",
      release: "Release to add it",
      choose: (role: string) => `Choose an image: ${role.toLowerCase()}`,
      generate: "Generate one",
      sending: "Sending…",
      replace: "Replace",
      useAs: "Use as",
      remove: (role: string) => `Remove the image: ${role.toLowerCase()}`,
      refusals: {
        type: (accepted: string) => `This type is not taken: ${accepted}.`,
        size: (max: string) => `Too large: ${max} at most.`,
        face: "No face here: the provider does not take real people in this slot.",
        failed: "The image could not be sent.",
      },
      untaken: (role: string, model: string) => `${model} does not take this slot: ${role.toLowerCase()}.`,
    },
    // @bodyshell:end
    // @bodyshell:if agents
    copy,
    thinking: {
      done: (seconds: number) => `Thought for ${formatSeconds(seconds)}`,
    },
    typing: { typing: "Typing" },
    scroller: {
      transcript: "Conversation",
      latest: "Go to the latest message",
    },
    prompt: {
      input: "Message",
      add: "Add",
      model: "Model",
      send: "Send",
      stop: "Stop",
    },
    feedback: {
      helpful: "Helpful answer",
      notHelpful: "Unhelpful answer",
    },
    activity: {
      working: "Thinking",
      done: (seconds: number | undefined) =>
        seconds === undefined ? "Done thinking" : `Thought for ${formatSeconds(seconds)}`,
    },
    toolCall: {
      status: { running: "Running", success: "Succeeded", error: "Failed", cancelled: "Cancelled" },
    },
    toolError: { retry: "Retry" },
    approval: {
      approve: "Allow once",
      always: "Always allow",
      deny: "Deny",
      details: "Show details",
      approved: "Allowed",
      denied: "Denied",
      risk: { low: "Low risk", medium: "Medium risk", high: "High risk" },
    },
    todo: {
      progress: (completed: number, total: number) => `${completed} of ${total}`,
      status: {
        "pending": "to do",
        "in-progress": "in progress",
        "completed": "done",
        "cancelled": "cancelled",
      },
    },
    code: { ...copy, writing: "Writing…" },
    diff: {
      added: (count: number) => `${count} line${plural(count)} added`,
      removed: (count: number) => `${count} line${plural(count)} removed`,
      addedLine: "Added:",
      removedLine: "Removed:",
      writing: "Writing…",
    },
    context: {
      title: "Context",
      used: (value: number) => `Context ${percent(value)} full`,
      free: "Free",
      compact: "Compact",
      compacting: "Compacting…",
    },
    attachments: {
      list: "Attachments",
      remove: (name: string) => `Remove ${name}`,
      sending: (value: number) => `Uploading: ${percent(value)}`,
      percent,
    },
    model: {
      model: "Model",
      search: "Search for a model",
      empty: "No model matches.",
      effort: "Reasoning effort",
    },
    reasoning: {
      thinking: "Thinking",
      done: (seconds: number | undefined) =>
        seconds === undefined ? "Done thinking" : `Thought for ${formatSeconds(seconds)}`,
    },
    branches: {
      previous: "Previous version",
      next: "Next version",
      position: (current: number, total: number) => `Version ${current} of ${total}`,
    },
    queue: {
      title: (count: number) => `${count} message${plural(count)} queued`,
      sendNow: "Send now",
      edit: "Edit in the prompt",
      remove: "Remove from the queue",
      attachments: (count: number) => `${count} attachment${plural(count)}`,
    },
    checkpoint: { restore: "Restore", restoring: "Restoring…" },
    terminal: {
      title: "Terminal",
      running: "Running",
      exit: (code: number) => `Exit code ${code}`,
      ...copy,
      clear: "Clear",
    },
    fileTree: {
      tree: "Changed files",
      added: (count: number) => `${count} line${plural(count)} added`,
      removed: (count: number) => `${count} line${plural(count)} removed`,
      change: { added: "new", modified: "modified", deleted: "deleted" },
    },
    stack: {
      frames: (count: number) => `${count} call${plural(count)}`,
      ...copy,
    },
    tests: {
      bar: (summary: string) => `Test results: ${summary}`,
      count: {
        passed: (count: number) => `${count} passed`,
        failed: (count: number) => `${count} failed`,
        skipped: (count: number) => `${count} skipped`,
        running: (count: number) => `${count} running`,
      },
      status: { passed: "Passed", failed: "Failed", skipped: "Skipped", running: "Running" },
      score: (passed: number, total: number) => `${passed} of ${total}`,
    },
    questions: {
      submit: "Answer",
      skip: "Skip",
      other: "Another answer",
      answered: "Answer:",
    },
    // @bodyshell:end
    // @bodyshell:if usage
    usage: {
      percent,
      reset: (when: string) => `Resets in ${when}`,
      pace: (value: number) => `Expected pace: ${percent(value)}`,
      trend: { up: "Rising", down: "Falling", steady: "Stable" },
    },
    quota: {
      left: (count: number) => `${count} message${plural(count)} left`,
      used: (used: number, limit: number) => `${used} of ${limit} used`,
      resets: (when: string) => `Back in ${when}`,
      meter: "Messages used",
    },
    // @bodyshell:end
    // New components' texts above (create-bodyshell new component).
  },
};
