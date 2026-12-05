// English messages: the source of every key. `fr.ts` must provide the same keys.
// Syntax: {name} is a value; "one | many" picks a form by count ({n} is the count); write {'@'} or {'|'} for
// those characters.

export default {
  common: {
    close: 'Close',
    // @bodyshell:if controls
    confirm: 'Confirm',
    cancel: 'Cancel',
    // @bodyshell:end
  },
  pages: {
    home: 'Home',
    // @bodyshell:if gallery
    components: 'Components',
    // @bodyshell:end
    settings: 'Settings',
  },
  nav: {
    label: 'Pages',
    expand: 'Show the page names',
    collapse: 'Hide the names',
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
    accent: 'Accent color',
    customAccent: 'Custom accent color',
    font: 'Interface font',
    systemFont: 'System',
    fontsListed: '{n} installed font in the list | {n} installed fonts in the list',
    fontsHint: 'Add the fonts installed on this device to the list',
    listFonts: 'List fonts',
    fontsDenied: 'Access to the installed fonts was denied.',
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
      empty: 'Nothing here',
    },
    number: {
      decrease: 'Decrease',
      increase: 'Increase',
    },
    tags: {
      remove: 'Remove {tag}',
    },
    rating: {
      value: '{step} of {max}',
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
    },
  },
  // @bodyshell:end
}
