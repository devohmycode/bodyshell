// French messages: the same as en.ts, which the compiler checks through their type.
import type { Messages } from "./index.ts";
import { formatSeconds } from "./en.ts";

// French uses the singular up to 1.
const plural = (count: number) => (count > 1 ? "s" : "");
/** A share as French writes it: "36 %", with a narrow no-break space. */
const percent = (value: number): string => `${value} %`;
// @bodyshell:if agents
const copy = { copy: "Copier", copied: "Copié" };
// @bodyshell:end
// @bodyshell:if controls
const calendar = {
  previousMonth: "Mois précédent",
  nextMonth: "Mois suivant",
  today: (date: string) => `${date}, aujourd'hui`,
};
// @bodyshell:end

export const fr: Messages = {
  pages: {
    home: "Accueil",
    // @bodyshell:if gallery
    components: "Composants",
    // @bodyshell:end
    // @bodyshell:if files
    files: "Fichiers",
    // @bodyshell:end
    settings: "Paramètres",
    // New page names above (create-bodyshell new page).
  },
  modes: {
    system: "Celui du système",
    light: "Clair",
    dark: "Sombre",
  },
  sidebar: {
    pages: "Pages",
    mode: "Mode",
    modeIs: (mode: string) => `Mode : ${mode}`,
    width: "Largeur de la barre latérale",
    widthHint: "Faire glisser, ou utiliser les flèches. Entrée ou double clic : la largeur par défaut.",
    open: "Ouvrir la barre latérale",
    show: (shortcut: string) => `Afficher la barre latérale (${shortcut})`,
    hide: (shortcut: string) => `Masquer la barre latérale (${shortcut})`,
    close: "Fermer la barre latérale",
  },
  notFound: {
    text: "Cette page n'existe pas.",
    back: "Revenir à l'accueil",
  },
  home: {
    intro:
      "Un point de départ pour une application React : des jetons de couleur en OKLCH, des thèmes clairs et sombres, des composants prêts à l'emploi et des réglages d'apparence conservés dans ce navigateur.",
    appearance: "Apparence",
    adjust: "Régler l'apparence",
    // @bodyshell:if gallery
    components: "Composants",
    componentsBefore: "Boutons, champs, menus, dialogues, sélecteur de couleur : chacun se trouve dans",
    componentsAfter: "et se copie tel quel.",
    seeComponents: "Voir les composants",
    // @bodyshell:end
    chart: "Couleurs des séries",
    chartHint: "Sept couleurs pour les graphiques, que chaque thème fournit avec sa palette.",
  },
  themes: {
    builtin: "Bodyshell (intégré)",
    light: "Thème clair",
    dark: "Thème sombre",
    preview: (label: string) => `Aperçu : ${label}`,
    hint: "Un thème pour le mode clair, un pour le mode sombre. Dans ce navigateur.",
    seeDark: (count: number) => `Voir les ${count} thèmes sombres`,
    seeLight: (count: number) => `Voir les ${count} thèmes clairs`,
  },
  settings: {
    title: "Paramètres",
    menu: "Catégories des paramètres",
    category: "Catégorie",
    categories: {
      general: "Général",
      appearance: "Apparence",
      shortcuts: "Raccourcis",
      about: "À propos",
    },
    toggleSidebar: "Afficher ou masquer la barre latérale",
    closeOverlay: "Fermer un dialogue ou un menu",
    escape: "Échap",
    application: "Application",
    version: "Version",
    interface: "Interface",
  },
  language: {
    label: "Langue",
    hint: "Celle du système suit la langue de l'appareil. Dans ce navigateur.",
    system: "Celle du système",
  },
  appearance: {
    mode: "Mode",
    modeHint: "Celui du système suit l'apparence claire ou sombre de l'appareil.",
    font: "Police",
    fontHint:
      "Atkinson Hyperlegible distingue les caractères qui se ressemblent (0 et O, l, 1 et I), dans le texte comme dans le code. Dans ce navigateur.",
    systemFont: "Celle du système",
    material: "Fond de la fenêtre",
    materialHint:
      "Mica teinte la fenêtre avec le fond d'écran du bureau et devient uni quand la fenêtre passe à l'arrière-plan. Acrylique laisse voir, flou, ce qui se trouve derrière la fenêtre : le texte peut alors moins ressortir. Dans cette application.",
    materials: {
      none: "Uni",
      mica: "Mica",
      acrylic: "Acrylique",
    },
    tint: "Teinte",
    tintHint:
      "Une couleur sur toute la fenêtre, barre latérale comprise : son opacité règle ce que le matériau laisse voir. Par défaut, le fond du thème. Dans cette application.",
    themeTint: "Celle du thème",
    resetTint: "Revenir à celle du thème",
  },
  effects: {
    title: "Effets visuels",
    enable: "Afficher un voile sur la page",
    hint: "Une couleur ou une image floue et légère, avec un grain. Le voile ne gêne pas le pointeur. Dans ce navigateur.",
    frost: "Givrer la zone de saisie",
    frostHint: "Du givre gagne les coins du champ où s'écrit une demande, derrière son texte. Dans ce navigateur.",
    blur: "Flou",
    opacity: "Intensité",
    contrast: "Contraste",
    brightness: "Luminosité",
    grain: "Grain",
    grainScale: "Taille du grain",
    blend: "Fusion",
    colour: "Couleur",
    image: "Utiliser une image",
    reset: "Réinitialiser",
    blends: {
      "normal": "Normal",
      "multiply": "Produit",
      "screen": "Superposition",
      "overlay": "Incrustation",
      "soft-light": "Lumière douce",
      "difference": "Différence",
    },
  },
  // @bodyshell:if files
  files: {
    back: "Précédent (Alt+Gauche)",
    forward: "Suivant (Alt+Droite)",
    up: "Dossier parent (Alt+Haut)",
    refresh: "Actualiser (F5)",
    path: "Chemin du dossier",
    editPath: "Saisir un chemin (Ctrl+L)",
    filter: "Filtrer (Ctrl+F)",
    tiles: "Afficher en vignettes",
    hidden: "Afficher les éléments masqués",
    preview: "Afficher le volet d'aperçu",
    places: "Emplacements",
    drives: "Lecteurs",
    columns: {
      name: "Nom",
      modified: "Modifié le",
      kind: "Type",
      size: "Taille",
    },
    empty: "Ce dossier est vide.",
    noMatch: "Rien ici ne correspond au filtre.",
    open: "Ouvrir",
    copyPath: "Copier le chemin",
    copied: "Copié",
    showInSystem: "Afficher dans le gestionnaire de fichiers",
    dismiss: "Fermer",
    place: {
      home: "Dossier personnel",
      desktop: "Bureau",
      documents: "Documents",
      downloads: "Téléchargements",
      pictures: "Images",
      music: "Musique",
      videos: "Vidéos",
      picked: "Dossier choisi",
    },
    kind: {
      folder: "Dossier",
      image: "Image",
      video: "Vidéo",
      audio: "Audio",
      archive: "Archive",
      code: "Code source",
      text: "Texte",
      document: "Document",
      spreadsheet: "Feuille de calcul",
      presentation: "Présentation",
      pdf: "Document PDF",
      program: "Programme",
      other: "Fichier",
    },
    fileOf: (extension: string) => `Fichier ${extension}`,
    size: {
      b: (n: string) => `${n} o`,
      kb: (n: string) => `${n} Ko`,
      mb: (n: string) => `${n} Mo`,
      gb: (n: string) => `${n} Go`,
      tb: (n: string) => `${n} To`,
    },
    items: (count: number) => `${count} élément${plural(count)}`,
    filtered: (shown: number, total: string) => `${shown} affiché${plural(shown)} sur ${total}`,
    fact: {
      contents: "Contenu",
      location: "Emplacement",
      kind: "Type",
      size: "Taille",
      modified: "Modifié le",
    },
    error: {
      missing: (subject: string) => `Impossible de trouver « ${subject} ».`,
      denied: (subject: string) => `Vous n'avez pas le droit d'ouvrir « ${subject} ».`,
      unknown: (subject: string) => `Un problème est survenu avec « ${subject} ».`,
      failed: "Un problème est survenu.",
    },
    driveFree: (free: string, total: string) => `${free} libres sur ${total}`,
    pick: {
      title: "Parcourir un dossier",
      body: "Choisissez un dossier de cet appareil pour le parcourir ici. Ses fichiers restent sur l'appareil.",
      action: "Choisir un dossier",
      another: "Autre dossier…",
    },
    unsupported: {
      title: "Impossible de parcourir des dossiers ici",
      body: "Parcourir des dossiers demande l'application de bureau, ou un navigateur basé sur Chromium comme Chrome ou Edge.",
    },
  },
  // @bodyshell:end
  // @bodyshell:if gallery
  gallery: {
    leadBefore: "Les composants de",
    leadAfter: ", dans le thème en cours.",
    families: "Familles de composants",
    // @bodyshell:if controls
    interface: "Interface",
    // @bodyshell:end
    // @bodyshell:if agents
    agents: "IA et agents",
    // @bodyshell:end
    // @bodyshell:if usage
    usage: "Fournisseurs et quotas",
    // @bodyshell:end
    // @bodyshell:if media
    media: "Média",
    // @bodyshell:end
    // @bodyshell:if generate
    generate: "Génération",
    // @bodyshell:end
  },
  // @bodyshell:end
  // New pages' texts above (create-bodyshell new page).
  ui: {
    colorPicker: {
      hues: {
        red: "rouge",
        orange: "orange",
        yellow: "jaune",
        green: "vert",
        cyan: "cyan",
        blue: "bleu",
        purple: "violet",
        pink: "rose",
      },
      area: "Saturation et luminosité",
      areaValue: (saturation: number, brightness: number) =>
        `Saturation ${percent(saturation)}, luminosité ${percent(brightness)}`,
      hue: "Teinte",
      opacity: "Opacité",
      field: "Couleur en hexadécimal ou en rgb()",
      presets: "Couleurs proposées",
    },
    resizable: {
      resize: (panel?: string) => (panel === undefined ? "Redimensionner les panneaux" : `Redimensionner : ${panel}`),
      hint: "Faire glisser, ou utiliser les flèches. Entrée ou double clic : replier le panneau, ou lui rendre sa taille de départ.",
    },
    // @bodyshell:if controls
    dialog: { close: "Fermer" },
    confirm: { cancel: "Annuler", close: "Fermer" },
    spinner: { loading: "Chargement" },
    field: { optional: "(facultatif)" },
    number: { decrease: "Diminuer", increase: "Augmenter" },
    pin: {
      character: (label: string, index: number, length: number) =>
        `${label}, caractère ${index} sur ${length}`,
    },
    tags: { remove: (tag: string) => `Retirer ${tag}` },
    rating: { value: (step: number, max: number) => `${step} sur ${max}` },
    combo: { placeholder: "Rechercher…", empty: "Aucun résultat", showChoices: "Afficher les choix" },
    breadcrumb: { label: "Fil d'Ariane", showHidden: "Afficher les niveaux masqués" },
    pagination: {
      label: "Pagination",
      previous: "Page précédente",
      next: "Page suivante",
      page: (page: number) => `Page ${page}`,
    },
    stepper: { announce: (current: number, total: number) => `Étape ${current} sur ${total}` },
    sheet: { close: "Fermer" },
    commandPalette: {
      title: "Palette de commandes",
      placeholder: "Rechercher une commande…",
      empty: "Aucune commande ne correspond.",
    },
    table: { empty: "Aucune donnée" },
    list: { empty: "Aucun élément" },
    toast: { close: "Fermer" },
    notifications: {
      title: "Notifications",
      open: (unread: number) => (unread === 0 ? "Notifications" : `Notifications, ${unread} non lue${plural(unread)}`),
      markAllRead: "Tout marquer comme lu",
      markRead: "Marquer comme lue",
      markUnread: "Marquer comme non lue",
      remove: (title: string) => `Retirer ${title}`,
      unread: "non lue",
      empty: "Aucune notification",
    },
    calendar,
    datePicker: {
      ...calendar,
      placeholder: "Choisir une date",
      rangePlaceholder: "Choisir une période",
      clear: "Effacer",
      presets: "Préréglages",
      preset: {
        today: "Aujourd'hui",
        yesterday: "Hier",
        last7Days: "7 derniers jours",
        last30Days: "30 derniers jours",
        thisWeek: "Cette semaine",
        thisMonth: "Ce mois-ci",
        lastMonth: "Le mois dernier",
        thisYear: "Cette année",
      },
    },
    miniCalendar: {
      label: "Jour",
      previous: "Jours précédents",
      next: "Jours suivants",
      today: calendar.today,
    },
    sortable: {
      handle: (name: string) => `Déplacer ${name}`,
      instructions:
        "Espace pour commencer le déplacement, les flèches pour déplacer, Espace pour déposer, Échap pour annuler.",
      lifted: (name: string, position: number, total: number) =>
        `Déplacement de ${name} commencé, place ${position} sur ${total}.`,
      moved: (name: string, position: number, total: number, column?: string) =>
        column === undefined ? `${name} : place ${position} sur ${total}.` : `${name} : ${column}, place ${position} sur ${total}.`,
      dropped: (name: string, position: number, total: number, column?: string) =>
        column === undefined
          ? `Déplacement de ${name} terminé, place ${position} sur ${total}.`
          : `Déplacement de ${name} terminé : ${column}, place ${position} sur ${total}.`,
      canceled: (name: string) => `Déplacement de ${name} annulé.`,
    },
    dropzone: {
      prompt: "Déposez des fichiers ici, ou choisissez-les",
      release: "Relâchez pour ajouter les fichiers",
    },
    uploads: {
      list: "Envois",
      queued: "En attente",
      sending: (value: number) => `Envoi : ${percent(value)}`,
      done: "Envoyé",
      failed: (reason?: string) => (reason === undefined ? "Échec" : `Échec : ${reason}`),
      canceled: "Annulé",
      refusedType: "Ce type de fichier n'est pas accepté",
      refusedSize: (max: string) => `Plus de ${max}`,
      refusedCount: (max: number) => `Pas plus de ${max} fichier${plural(max)}`,
      cancel: (name: string) => `Annuler ${name}`,
      retry: (name: string) => `Relancer ${name}`,
      remove: (name: string) => `Retirer ${name}`,
    },
    // @bodyshell:end
    // @bodyshell:if editor
    richText: {
      toolbar: "Mise en forme",
      content: "Texte",
      bold: "Gras",
      italic: "Italique",
      strike: "Barré",
      code: "Code",
      heading1: "Titre 1",
      heading2: "Titre 2",
      heading3: "Titre 3",
      bulletList: "Liste à puces",
      orderedList: "Liste numérotée",
      blockquote: "Citation",
      codeBlock: "Bloc de code",
      link: "Lien",
      linkUrl: "Adresse du lien",
      linkApply: "Appliquer",
      linkRemove: "Retirer le lien",
      undo: "Annuler",
      redo: "Rétablir",
    },
    // @bodyshell:end
    // @bodyshell:if media
    transport: {
      play: "Lire",
      pause: "Mettre en pause",
      stepBack: "Reculer d'un pas",
      stepForward: "Avancer d'un pas",
      position: "Position",
      rate: "Vitesse de lecture",
      rateValue: (rate: number) => `${String(rate).replace(".", ",")}×`,
      loopStart: "Commencer la boucle ici (A)",
      loopEnd: "Finir la boucle ici (B)",
      clearLoop: "Effacer la boucle",
      loop: (start: string, end: string) => `Boucle de ${start} à ${end}`,
    },
    shortcuts: {
      title: "Raccourcis clavier",
      close: "Fermer",
      playPause: "Lire ou mettre en pause",
      back10: "Reculer de 10 secondes",
      forward10: "Avancer de 10 secondes",
      stepBack: "Reculer d'un pas",
      stepForward: "Avancer d'un pas",
      back1: "Reculer d'une seconde",
      forward1: "Avancer d'une seconde",
      start: "Aller au début",
      end: "Aller à la fin",
      jump: (value: number) => `Aller à ${percent(value)}`,
      jumpRange: "Aller à un dixième de la durée",
      loopStart: "Commencer la boucle ici",
      loopEnd: "Finir la boucle ici",
      clearLoop: "Effacer la boucle",
      slower: "Plus lent",
      faster: "Plus rapide",
      mute: "Couper ou rétablir le son",
      fullscreen: "Plein écran",
      help: "Afficher les raccourcis",
      keys: { space: "Espace", shift: "Maj", home: "Début", end: "Fin" },
    },
    timeline: {
      timeline: "Ligne de temps",
      clip: "clip",
      keys: "Les flèches passent d'un clip à l'autre, Alt et les flèches déplacent la sélection, S coupe à la tête de lecture, Q et W y rognent, Suppr supprime, N active ou coupe le magnétisme.",
      mute: "Muet",
      solo: "Solo",
      lock: "Verrouiller",
      undo: "Annuler",
      redo: "Rétablir",
      split: "Couper à la tête de lecture",
      remove: "Supprimer",
      snap: "Magnétisme",
      zoomIn: "Zoom avant",
      zoomOut: "Zoom arrière",
      fit: "Afficher toute la ligne de temps",
      move: "Déplacer",
      trim: "Rogner",
      cut: "Couper",
      paste: "Coller",
      clipPlace: (label: string, start: string, end: string) => `${label}, de ${start} à ${end}`,
      proposed: (label: string, change: "added" | "changed" | "removed") =>
        change === "added" ? `Proposé : ajouter ${label}` : change === "changed" ? `Proposé : modifier ${label}` : `Proposé : retirer ${label}`,
      done: (label: string) => `${label} : fait`,
      refused: (reason: "locked" | "overlap" | "missing"): string =>
        reason === "locked" ? "Refusé : la piste est verrouillée" : reason === "overlap" ? "Refusé : des clips se chevaucheraient" : "Rien à modifier",
      undone: (label: string) => `Annulé : ${label}`,
      redone: (label: string) => `Rétabli : ${label}`,
      copied: (count: number) => `${count} clip${plural(count)} copié${plural(count)}`,
    },
    // @bodyshell:end
    // @bodyshell:if generate
    generationQueue: {
      list: "Générations",
      empty: "Aucune génération en cours.",
      states: {
        draft: "Brouillon",
        submitted: "Envoyée",
        queued: "En file",
        starting: "Démarrage",
        running: "En cours",
        finalizing: "Finalisation",
        succeeded: "Terminée",
        failed: "Échouée",
        blocked: "Bloquée",
        canceled: "Annulée",
      },
      kinds: { image: "Image", video: "Vidéo", speech: "Voix", render: "Rendu" },
      queuePosition: (position: number): string =>
        position === 0 ? "Prochaine dans la file" : `${position} avant elle dans la file`,
      elapsed: (time: string) => time,
      elapsedOf: (time: string, expected: string) => `${time} sur environ ${expected}`,
      took: (time: string) => `Durée : ${time}`,
      cost: (amount: number, unit: string) =>
        `${String(amount).replace(".", ",")} ${unit === "credits" ? `crédit${plural(amount)}` : unit}`,
      progress: "Progression",
      logs: (lines: number) => `Journal, ${lines} ligne${plural(lines)}`,
      send: "Générer",
      cancel: "Annuler",
      retry: "Relancer",
      remove: "Retirer",
      open: "Ouvrir le résultat",
      blockedHint: "Modifiez la demande pour réessayer.",
      errors: {
        content_policy: "Le fournisseur a refusé la demande pour son contenu.",
        offline_failure: "Le modèle hors ligne a échoué, comme demandé.",
        interrupted: "La page a été rechargée avant la réponse du fournisseur.",
        no_adapter: "Aucun adaptateur n'est prévu pour ce fournisseur.",
        no_output: "Le fournisseur n'a rendu aucun fichier.",
        no_voice: "Aucune voix n'a été choisie.",
        lost: "Le résultat a été perdu avant d'être gardé.",
        store_failed: "Le résultat n'a pas pu être gardé.",
      },
      ended: (kind: string, state: string) => `${kind} : ${state.toLowerCase()}`,
    },
    generationComposer: {
      prompt: "Prompt",
      placeholder: "Décrivez ce qu'il faut créer…",
      mode: "Mode",
      generate: "Générer",
      cost: (amount: number, unit: string, rate: number, seconds: number | null, count: number) => {
        const number = (value: number) => String(value).replace(".", ",");
        const total = unit === "credits" ? `${number(amount)} crédit${plural(amount)}` : `${number(amount)} ${unit}`;
        const detail = [seconds === null ? null : `${number(rate)} × ${seconds} s`, count > 1 ? `× ${count}` : null].filter((part) => part !== null);
        return detail.length === 0 ? total : `${total} (${detail.join(" ")})`;
      },
      issues: {
        model: "Choisissez un modèle.",
        unavailable: "Ce modèle n'est pas disponible.",
        paid: "Ce modèle demande une offre payante.",
        empty: "Écrivez un prompt.",
        "too-long": "Le prompt est trop long pour ce modèle.",
        balance: "Il ne reste pas assez de crédits pour cette demande.",
      },
      length: (count: number, max: number) => `${count} / ${max}`,
      improve: "Améliorer le prompt",
      improving: "Amélioration du prompt",
      before: "Avant",
      after: "Après",
      accept: "L'utiliser",
      discard: "Garder le mien",
      undo: "Défaire l'amélioration",
      blocked: "Refusé par la modération :",
      adjusted: (settings: string) => `Ajusté pour ce modèle : ${settings}.`,
      shortcut: "Ctrl+Entrée lance la génération.",
    },
    modelPicker: {
      model: "Modèle",
      modes: {
        "text-to-image": "Texte vers image",
        "image-to-image": "Image vers image",
        "text-to-video": "Texte vers vidéo",
        "image-to-video": "Image vers vidéo",
        "text-to-speech": "Texte vers voix",
      },
      status: { deprecated: "Obsolète", unavailable: "Indisponible", paid: "Offre payante" },
      upTo: (seconds: number) => `jusqu'à ${seconds} s`,
      price: (amount: number, unit: string, per: "output" | "second") =>
        `${unit === "credits" ? `${String(amount).replace(".", ",")} crédit${plural(amount)}` : `${String(amount).replace(".", ",")} ${unit}`} ${per === "second" ? "la seconde" : "le rendu"}`,
    },
    generationParams: {
      params: "Paramètres",
      settings: {
        aspectRatio: "Format",
        resolution: "Résolution",
        duration: "Durée",
        count: "Rendus",
        seed: "Graine",
        fps: "Images par seconde",
        camera: "Mouvement de caméra",
        styles: "Styles",
      },
      untaken: (setting: string, model: string) => `${model} ne prend pas ce réglage : ${setting.toLowerCase()}.`,
      valueUntaken: (model: string) => `Pas avec ${model}`,
      seconds: (seconds: number) => `${seconds} s`,
      outputs: (count: number) => `×${count}`,
      fps: (fps: number) => `${fps} i/s`,
      randomSeed: "Graine au hasard",
      seed: (seed: number) => `Graine ${seed}`,
      lockSeed: "Garder cette graine",
      rollSeed: "Une autre graine",
    },
    cameraPresets: {
      camera: "Mouvement de caméra",
      none: "Aucun",
      moves: {
        static: "Fixe",
        pan: "Panoramique",
        tracking: "Travelling",
        "dolly-in": "Dolly avant",
        "dolly-out": "Dolly arrière",
        crane: "Grue",
        orbit: "Orbite",
        pov: "Vue subjective",
      },
      intensity: "Intensité",
    },
    stylePresets: {
      styles: "Styles",
      add: "Ajouter un style",
      empty: "Aucun style pour l'instant.",
      weight: (style: string) => `Poids de ${style}`,
      remove: (style: string) => `Retirer ${style}`,
    },
    referenceSlots: {
      references: "Références",
      mode: "Mode des références",
      modes: { text: "Texte", images: "Images", ingredients: "Ingrédients" },
      textHint: "Le prompt seul guide la génération.",
      roles: { start: "Image de début", end: "Image de fin", character: "Personnage", style: "Style", subject: "Sujet" },
      empty: "Déposez une image, ou choisissez-en une",
      release: "Lâchez pour l'ajouter",
      choose: (role: string) => `Choisir une image : ${role.toLowerCase()}`,
      generate: "En générer une",
      sending: "Envoi…",
      replace: "Remplacer",
      useAs: "Utiliser comme",
      remove: (role: string) => `Retirer l'image : ${role.toLowerCase()}`,
      refusals: {
        type: (accepted: string) => `Ce type n'est pas pris : ${accepted}.`,
        size: (max: string) => `Trop lourde : ${max} au plus.`,
        face: "Pas de visage ici : le fournisseur n'accepte pas de vraies personnes dans cet emplacement.",
        failed: "L'image n'a pas pu être envoyée.",
      },
      untaken: (role: string, model: string) => `${model} ne prend pas cet emplacement : ${role.toLowerCase()}.`,
    },
    // @bodyshell:end
    // @bodyshell:if agents
    copy,
    thinking: {
      done: (seconds: number) => `Réflexion pendant ${formatSeconds(seconds)}`,
    },
    typing: { typing: "Écriture en cours" },
    scroller: {
      transcript: "Conversation",
      latest: "Aller au dernier message",
    },
    prompt: {
      input: "Message",
      add: "Ajouter",
      model: "Modèle",
      send: "Envoyer",
      stop: "Arrêter",
    },
    feedback: {
      helpful: "Réponse utile",
      notHelpful: "Réponse peu utile",
    },
    activity: {
      working: "Réflexion en cours",
      done: (seconds: number | undefined) =>
        seconds === undefined ? "Réflexion terminée" : `Réflexion pendant ${formatSeconds(seconds)}`,
    },
    toolCall: {
      status: { running: "En cours", success: "Réussi", error: "Échec", cancelled: "Annulé" },
    },
    toolError: { retry: "Réessayer" },
    approval: {
      approve: "Autoriser une fois",
      always: "Toujours autoriser",
      deny: "Refuser",
      details: "Voir les détails",
      approved: "Autorisé",
      denied: "Refusé",
      risk: { low: "Risque faible", medium: "Risque moyen", high: "Risque élevé" },
    },
    todo: {
      progress: (completed: number, total: number) => `${completed} sur ${total}`,
      status: {
        "pending": "à faire",
        "in-progress": "en cours",
        "completed": "terminée",
        "cancelled": "abandonnée",
      },
    },
    code: { ...copy, writing: "Écriture…" },
    diff: {
      added: (count: number) => `${count} ligne${plural(count)} ajoutée${plural(count)}`,
      removed: (count: number) => `${count} ligne${plural(count)} supprimée${plural(count)}`,
      addedLine: "Ajoutée :",
      removedLine: "Supprimée :",
      writing: "Écriture…",
    },
    context: {
      title: "Contexte",
      used: (value: number) => `Contexte rempli à ${percent(value)}`,
      free: "Libre",
      compact: "Compacter",
      compacting: "Compactage…",
    },
    attachments: {
      list: "Pièces jointes",
      remove: (name: string) => `Retirer ${name}`,
      sending: (value: number) => `Envoi : ${percent(value)}`,
      percent,
    },
    model: {
      model: "Modèle",
      search: "Chercher un modèle",
      empty: "Aucun modèle ne correspond.",
      effort: "Effort de réflexion",
    },
    reasoning: {
      thinking: "Réflexion en cours",
      done: (seconds: number | undefined) =>
        seconds === undefined ? "Réflexion terminée" : `Réflexion pendant ${formatSeconds(seconds)}`,
    },
    branches: {
      previous: "Version précédente",
      next: "Version suivante",
      position: (current: number, total: number) => `Version ${current} sur ${total}`,
    },
    queue: {
      title: (count: number) => `${count} message${plural(count)} en attente`,
      sendNow: "Envoyer maintenant",
      edit: "Reprendre dans la saisie",
      remove: "Retirer de la file",
      attachments: (count: number) => `${count} pièce${plural(count)} jointe${plural(count)}`,
    },
    checkpoint: { restore: "Restaurer", restoring: "Restauration…" },
    terminal: {
      title: "Terminal",
      running: "En cours",
      exit: (code: number) => `Code de sortie ${code}`,
      ...copy,
      clear: "Effacer",
    },
    fileTree: {
      tree: "Fichiers modifiés",
      added: (count: number) => `${count} ligne${plural(count)} ajoutée${plural(count)}`,
      removed: (count: number) => `${count} ligne${plural(count)} supprimée${plural(count)}`,
      change: { added: "nouveau", modified: "modifié", deleted: "supprimé" },
    },
    stack: {
      frames: (count: number) => `${count} appel${plural(count)}`,
      ...copy,
    },
    tests: {
      bar: (summary: string) => `Résultats des tests : ${summary}`,
      count: {
        passed: (count: number) => `${count} réussi${plural(count)}`,
        failed: (count: number) => `${count} échoué${plural(count)}`,
        skipped: (count: number) => `${count} ignoré${plural(count)}`,
        running: (count: number) => `${count} en cours`,
      },
      status: { passed: "Réussi", failed: "Échoué", skipped: "Ignoré", running: "En cours" },
      score: (passed: number, total: number) => `${passed} sur ${total}`,
    },
    questions: {
      submit: "Répondre",
      skip: "Passer",
      other: "Autre réponse",
      answered: "Réponse :",
    },
    // @bodyshell:end
    // @bodyshell:if usage
    usage: {
      percent,
      reset: (when: string) => `Réinitialisation dans ${when}`,
      pace: (value: number) => `Rythme attendu : ${percent(value)}`,
      trend: { up: "En hausse", down: "En baisse", steady: "Stable" },
    },
    quota: {
      left: (count: number) => `${count} message${plural(count)} restant${plural(count)}`,
      used: (used: number, limit: number) => `${used} sur ${limit} utilisés`,
      resets: (when: string) => `Retour dans ${when}`,
      meter: "Messages utilisés",
    },
    // @bodyshell:end
    // New components' texts above (create-bodyshell new component).
  },
};
