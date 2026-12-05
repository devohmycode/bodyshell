// French messages. Same keys as `en.ts`; the compiler reports a missing or extra key.

import type { MessageSchema } from '.'

const fr: MessageSchema = {
  common: {
    close: 'Fermer',
    // @bodyshell:if agents
    copy: 'Copier',
    copied: 'Copié',
    // @bodyshell:end
    // @bodyshell:if controls
    confirm: 'Confirmer',
    cancel: 'Annuler',
    // @bodyshell:end
  },
  pages: {
    home: 'Accueil',
    // @bodyshell:if files
    files: 'Fichiers',
    // @bodyshell:end
    // @bodyshell:if gallery
    components: 'Composants',
    // @bodyshell:end
    settings: 'Paramètres',
    // New page names above (create-bodyshell new page).
  },
  nav: {
    label: 'Pages',
  },
  // @bodyshell:if desktop
  window: {
    minimize: 'Réduire',
    maximize: 'Agrandir ou restaurer',
  },
  // @bodyshell:end
  language: {
    title: 'Langue',
    system: 'Système',
  },
  home: {
    changeBanner: 'Changer la bannière',
    adjustAppearance: 'Régler l\'apparence',
    sample: 'Les réglages d\'apparence restent dans ce navigateur.',
    localDisk: 'Disque local',
    used: '{percent} utilisés',
  },
  settings: {
    intro: 'Interface d\'apparence : thème sombre, superposition floue, grain et filtres réglables. Les choix sont conservés dans ce navigateur.',
    categories: 'Catégories',
    sections: {
      general: 'Général',
      appearance: 'Apparence de l\'interface utilisateur',
      shortcuts: 'Raccourcis',
      about: 'À propos',
    },
    example: 'Cette catégorie est un exemple. Placez ici les réglages de votre application.',
  },
  appearance: {
    withValue: '{label} : {value}',
    theme: 'Thème',
    themes: {
      dark: 'Sombre',
      light: 'Clair',
      system: 'Système',
    },
    font: 'Police de l\'interface',
    systemFont: 'Système',
    fontsListed: '{n} police installée dans la liste | {n} polices installées dans la liste',
    fontsHint: 'Ajouter à la liste les polices installées sur cet appareil',
    listFonts: 'Lister les polices',
    fontsDenied: 'L\'accès aux polices installées a été refusé.',
    icons: 'Thème d\'icônes',
    iconThemes: {
      default: 'Par défaut',
      outline: 'Contour',
      filled: 'Plein',
    },
    folders: 'Dossiers',
    folderIcons: 'Thème des dossiers',
    files: 'Fichiers',
    fileIcons: 'Thème des fichiers',
    banner: 'Bannière média de la page d\'accueil',
    viewHome: 'Voir l\'accueil',
    showBanner: 'Afficher la bannière',
    effects: 'Effets visuels',
    resetEffects: 'Réinitialiser les effets visuels',
    enableEffects: 'Activer les effets visuels',
    sameSettings: 'Utiliser les mêmes paramètres pour toutes les pages',
    sameSettingsShort: 'Mêmes paramètres pour toutes les pages',
    pauseOverlay: 'Mettre en pause la vidéo d\'arrière-plan quand l\'app est inactive',
    pauseOverlayShort: 'Pause de la vidéo d\'arrière-plan',
    pauseBanner: 'Mettre en pause la vidéo de la bannière quand l\'app est inactive',
    pauseBannerShort: 'Pause de la vidéo de bannière',
    // @bodyshell:if agents
    promptFrost: 'Givre sur la zone de saisie',
    promptFrostShort: 'Givrer la zone de saisie',
    // @bodyshell:end
    pageToCustomize: 'Page à personnaliser',
    overlayBlur: 'Flou de superposition',
    overlayOpacity: 'Opacité de superposition',
    mediaContrast: 'Contraste du média',
    mediaBrightness: 'Luminosité du média',
    overlayNoise: 'Bruit de superposition',
    noiseScale: 'Échelle du bruit',
    overlayBackground: 'Fond de superposition',
    nextBackground: 'Fond suivant',
    blendMode: 'Mode de fusion',
    blendTarget: 'Cible de fusion',
    blendInterface: 'Interface',
    blendBackground: 'Fond',
    tint: 'Teinte',
    customTint: 'Teinte personnalisée',
    style: 'Paramètres de style',
    resetStyle: 'Réinitialiser le style',
    brightness: 'Luminosité',
    contrast: 'Contraste',
    dialogBlur: 'Flou d\'arrière-plan du dialogue',
    dialogBlurShort: 'Flou du dialogue',
    driveMeter: 'Afficher l\'indicateur d\'espace disque',
    driveStyle: 'Style d\'indicateur d\'espace disque',
    driveStyleShort: 'Style de l\'indicateur',
    driveStyles: {
      linearVertical: 'Linéaire (vertical)',
      linearHorizontal: 'Linéaire (horizontal)',
      circular: 'Circulaire',
    },
  },
  blend: {
    'normal': 'Normal',
    'darken': 'Obscurcir',
    'multiply': 'Produit',
    'color-burn': 'Densité couleur +',
    'lighten': 'Éclaircir',
    'screen': 'Superposition',
    'color-dodge': 'Densité couleur −',
    'plus-lighter': 'Ajout',
    'overlay': 'Incrustation',
    'soft-light': 'Lumière douce',
    'hard-light': 'Lumière crue',
    'difference': 'Différence',
    'exclusion': 'Exclusion',
    'color': 'Couleur',
    'luminosity': 'Luminosité',
  },
  media: {
    manager: 'Gestionnaire de fond',
    feedsBanner: 'Le fond choisi alimente la bannière.',
    feedsOverlay: 'Le fond choisi alimente la superposition.',
    import: 'Importer une image ou une vidéo',
    names: {
      brume: 'Brume',
      lueur: 'Lueur',
      braise: 'Braise',
      foret: 'Forêt',
      aquarelle: 'Aquarelle',
    },
    errors: {
      notMedia: 'Choisissez une image ou une vidéo.',
      videoTooBig: 'La vidéo dépasse 8 Mo. Choisissez un extrait plus court.',
      imageTooBig: 'L\'image dépasse 1,8 Mo. Choisissez un fichier plus léger.',
    },
  },
  // @bodyshell:if controls
  controls: {
    breadcrumb: {
      label: 'Fil d\'Ariane',
      showHidden: 'Afficher les niveaux masqués',
    },
    pagination: {
      label: 'Pagination',
      previous: 'Page précédente',
      next: 'Page suivante',
    },
    spinner: {
      label: 'Chargement',
    },
    stepper: {
      announce: 'Étape {current} sur {total}',
    },
    combo: {
      placeholder: 'Rechercher…',
      empty: 'Aucun résultat',
      showChoices: 'Afficher les choix',
    },
    commandPalette: {
      title: 'Palette de commandes',
      placeholder: 'Rechercher une commande…',
      empty: 'Aucune commande ne correspond.',
    },
    table: {
      empty: 'Aucune donnée',
    },
    list: {
      empty: 'Aucun élément',
    },
    number: {
      decrease: 'Diminuer',
      increase: 'Augmenter',
    },
    pin: {
      character: '{label}, caractère {index} sur {length}',
    },
    tags: {
      remove: 'Retirer {tag}',
    },
    rating: {
      value: '{step} sur {max}',
    },
    colorPicker: {
      hues: {
        red: 'rouge',
        orange: 'orange',
        yellow: 'jaune',
        green: 'vert',
        cyan: 'cyan',
        blue: 'bleu',
        purple: 'violet',
        pink: 'rose',
      },
      area: 'Saturation et luminosité',
      areaValue: 'Saturation {saturation} %, luminosité {brightness} %',
      hue: 'Teinte',
      opacity: 'Opacité',
      field: 'Couleur en hexadécimal ou en rgb()',
      presets: 'Couleurs proposées',
    },
    panels: {
      resize: 'Redimensionner les panneaux',
      resizeOf: 'Redimensionner : {name}',
      hint: 'Faire glisser, ou utiliser les flèches. Entrée ou double clic : replier le panneau, ou lui rendre sa taille de départ.',
    },
    dropzone: {
      prompt: 'Déposez des fichiers ici, ou choisissez-les',
      release: 'Relâchez pour ajouter les fichiers',
    },
    uploads: {
      list: 'Envois',
      queued: 'En attente',
      sending: 'Envoi : {percent}',
      done: 'Envoyé',
      failed: 'Échec',
      failedBecause: 'Échec : {reason}',
      canceled: 'Annulé',
      refusedType: 'Ce type de fichier n\'est pas accepté',
      refusedSize: 'Plus de {max}',
      refusedCount: 'Pas plus de {max} fichier | Pas plus de {max} fichiers',
      cancel: 'Annuler {name}',
      retry: 'Relancer {name}',
      remove: 'Retirer {name}',
    },
    calendar: {
      previousMonth: 'Mois précédent',
      nextMonth: 'Mois suivant',
      today: '{date}, aujourd\'hui',
    },
    datePicker: {
      placeholder: 'Choisir une date',
      rangePlaceholder: 'Choisir une période',
      clear: 'Effacer',
      presets: 'Préréglages',
      preset: {
        today: 'Aujourd\'hui',
        yesterday: 'Hier',
        last7Days: '7 derniers jours',
        last30Days: '30 derniers jours',
        thisWeek: 'Cette semaine',
        thisMonth: 'Ce mois-ci',
        lastMonth: 'Le mois dernier',
        thisYear: 'Cette année',
      },
    },
    miniCalendar: {
      label: 'Jour',
      previous: 'Jours précédents',
      next: 'Jours suivants',
    },
    sortable: {
      handle: 'Déplacer {name}',
      instructions: 'Espace pour commencer le déplacement, les flèches pour déplacer, Espace pour déposer, Échap pour annuler.',
      lifted: 'Déplacement de {name} commencé, place {position} sur {total}.',
      moved: '{name} : place {position} sur {total}.',
      movedIn: '{name} : {column}, place {position} sur {total}.',
      dropped: 'Déplacement de {name} terminé, place {position} sur {total}.',
      droppedIn: 'Déplacement de {name} terminé : {column}, place {position} sur {total}.',
      canceled: 'Déplacement de {name} annulé.',
    },
    notifications: {
      title: 'Notifications',
      open: 'Notifications | Notifications, {n} non lue | Notifications, {n} non lues',
      markAllRead: 'Tout marquer comme lu',
      markRead: 'Marquer comme lue',
      markUnread: 'Marquer comme non lue',
      remove: 'Retirer {title}',
      unread: 'non lue',
      empty: 'Aucune notification',
    },
  },
  // @bodyshell:end
  // @bodyshell:if editor
  editor: {
    toolbar: 'Mise en forme',
    content: 'Texte',
    bold: 'Gras',
    italic: 'Italique',
    strike: 'Barré',
    code: 'Code',
    heading1: 'Titre 1',
    heading2: 'Titre 2',
    heading3: 'Titre 3',
    bulletList: 'Liste à puces',
    orderedList: 'Liste numérotée',
    blockquote: 'Citation',
    codeBlock: 'Bloc de code',
    link: 'Lien',
    linkUrl: 'Adresse du lien',
    linkApply: 'Appliquer',
    linkRemove: 'Retirer le lien',
    undo: 'Annuler',
    redo: 'Rétablir',
  },
  // @bodyshell:end
  // @bodyshell:if media
  player: {
    transport: {
      play: 'Lire',
      pause: 'Mettre en pause',
      stepBack: 'Reculer d\'un pas',
      stepForward: 'Avancer d\'un pas',
      position: 'Position',
      rate: 'Vitesse de lecture',
      rateValue: '{rate}×',
      loopStart: 'Commencer la boucle ici (A)',
      loopEnd: 'Finir la boucle ici (B)',
      clearLoop: 'Effacer la boucle',
      loop: 'Boucle de {start} à {end}',
    },
    shortcuts: {
      title: 'Raccourcis clavier',
      playPause: 'Lire ou mettre en pause',
      back10: 'Reculer de 10 secondes',
      forward10: 'Avancer de 10 secondes',
      stepBack: 'Reculer d\'un pas',
      stepForward: 'Avancer d\'un pas',
      back1: 'Reculer d\'une seconde',
      forward1: 'Avancer d\'une seconde',
      start: 'Aller au début',
      end: 'Aller à la fin',
      jump: 'Aller à {percent} %',
      jumpRange: 'Aller à un dixième de la durée',
      loopStart: 'Commencer la boucle ici',
      loopEnd: 'Finir la boucle ici',
      clearLoop: 'Effacer la boucle',
      slower: 'Plus lent',
      faster: 'Plus rapide',
      mute: 'Couper ou rétablir le son',
      fullscreen: 'Plein écran',
      help: 'Afficher les raccourcis',
    },
    keys: {
      space: 'Espace',
      shift: 'Maj',
      home: 'Début',
      end: 'Fin',
    },
  },
  // @bodyshell:end
  // @bodyshell:if agents
  agents: {
    writing: 'Écriture…',
    thought: {
      working: 'Réflexion en cours',
      done: 'Réflexion terminée',
      doneFor: 'Réflexion pendant {duration}',
    },
    lines: {
      added: '{n} ligne ajoutée | {n} lignes ajoutées',
      removed: '{n} ligne supprimée | {n} lignes supprimées',
      addedLine: 'Ajoutée :',
      removedLine: 'Supprimée :',
    },
    attachments: {
      label: 'Pièces jointes',
      uploading: 'Envoi : {percent}',
      remove: 'Retirer {name}',
    },
    chat: {
      typing: 'Écriture en cours',
    },
    checkpoint: {
      label: 'Point de reprise',
      restore: 'Restaurer',
      restoring: 'Restauration…',
    },
    context: {
      label: 'Contexte rempli à {percent}',
      title: 'Contexte',
      usedOf: '{used} sur {limit}',
      free: 'Libre',
      compact: 'Compacter',
      compacting: 'Compactage…',
    },
    fileTree: {
      label: 'Fichiers modifiés',
      changes: {
        added: 'nouveau',
        modified: 'modifié',
        deleted: 'supprimé',
      },
    },
    messageActions: {
      label: 'Actions sur le message',
      retry: 'Redemander',
      helpful: 'Réponse utile',
      unhelpful: 'Réponse peu utile',
    },
    branches: {
      position: 'Version {current} sur {count}',
      previous: 'Version précédente',
      next: 'Version suivante',
    },
    queue: {
      title: '{n} message en attente | {n} messages en attente',
      attachments: '{n} pièce jointe | {n} pièces jointes',
      sendNow: 'Envoyer maintenant',
      edit: 'Reprendre dans la saisie',
      remove: 'Retirer de la file',
    },
    scroller: {
      label: 'Conversation',
      latest: 'Aller au dernier message',
    },
    model: {
      label: 'Modèle',
      effort: 'Effort de réflexion',
      search: 'Chercher un modèle',
      empty: 'Aucun modèle ne correspond.',
    },
    prompt: {
      placeholder: 'Écrivez un message…',
      label: 'Message',
      add: 'Ajouter',
      stop: 'Arrêter',
      send: 'Envoyer',
    },
    question: {
      answered: 'Réponse :',
      other: 'Autre réponse',
      skip: 'Passer',
      submit: 'Répondre',
    },
    sources: {
      count: '{n} source | {n} sources',
    },
    stack: {
      calls: '{n} appel | {n} appels',
    },
    suggestions: {
      label: 'Suggestions',
    },
    terminal: {
      title: 'Terminal',
      running: 'En cours',
      exitCode: 'Code de sortie {code}',
      clear: 'Effacer',
    },
    tests: {
      states: {
        passed: 'Réussi',
        failed: 'Échoué',
        skipped: 'Ignoré',
        running: 'En cours',
      },
      counts: {
        passed: '{count} réussi(s)',
        failed: '{count} échoué(s)',
        skipped: '{count} ignoré(s)',
        running: '{count} en cours',
      },
      summary: 'Résultats des tests : {list}',
      score: '{passed} sur {total}',
    },
    todo: {
      title: 'Plan',
      count: '{done} sur {total}',
      states: {
        'pending': 'à faire',
        'in-progress': 'en cours',
        'completed': 'terminée',
        'cancelled': 'abandonnée',
      },
    },
    approval: {
      details: 'Voir les détails',
      risk: {
        low: 'Risque faible',
        medium: 'Risque moyen',
        high: 'Risque élevé',
      },
      allowed: 'Autorisé',
      denied: 'Refusé',
      deny: 'Refuser',
      always: 'Toujours autoriser',
      once: 'Autoriser une fois',
    },
    tool: {
      arguments: 'Arguments',
      result: 'Résultat',
      retry: 'Réessayer',
      states: {
        running: 'En cours',
        success: 'Réussi',
        error: 'Échec',
        cancelled: 'Annulé',
      },
    },
  },
  // @bodyshell:end
  // @bodyshell:if usage
  usage: {
    quota: {
      unit: 'message',
      units: 'messages',
      left: '{count} {unit} restant | {count} {units} restants',
      used: '{used} sur {limit} utilisés',
      meter: '{units} utilisés',
      backIn: 'Retour dans {time}',
    },
    bar: {
      pace: 'Rythme attendu : {percent}',
      resets: 'Réinitialisation dans {time}',
    },
    card: {
      caption: 'utilisés',
      trends: {
        up: 'En hausse',
        down: 'En baisse',
        steady: 'Stable',
      },
    },
  },
  // @bodyshell:end
  // @bodyshell:if files
  files: {
    back: 'Précédent (Alt+Gauche)',
    forward: 'Suivant (Alt+Droite)',
    up: 'Dossier parent (Alt+Haut)',
    refresh: 'Actualiser (F5)',
    path: 'Chemin du dossier',
    editPath: 'Saisir un chemin (Ctrl+L)',
    filter: 'Filtrer (Ctrl+F)',
    tiles: 'Afficher en vignettes',
    hidden: 'Afficher les éléments masqués',
    preview: 'Afficher le volet d’aperçu',
    places: 'Emplacements',
    drives: 'Lecteurs',
    columns: {
      name: 'Nom',
      modified: 'Modifié le',
      kind: 'Type',
      size: 'Taille',
    },
    empty: 'Ce dossier est vide.',
    noMatch: 'Rien ici ne correspond au filtre.',
    open: 'Ouvrir',
    copyPath: 'Copier le chemin',
    copied: 'Copié',
    showInSystem: 'Afficher dans le gestionnaire de fichiers',
    place: {
      home: 'Dossier personnel',
      desktop: 'Bureau',
      documents: 'Documents',
      downloads: 'Téléchargements',
      pictures: 'Images',
      music: 'Musique',
      videos: 'Vidéos',
      picked: 'Dossier choisi',
    },
    kind: {
      folder: 'Dossier',
      image: 'Image',
      video: 'Vidéo',
      audio: 'Audio',
      archive: 'Archive',
      code: 'Code source',
      text: 'Texte',
      document: 'Document',
      spreadsheet: 'Feuille de calcul',
      presentation: 'Présentation',
      pdf: 'Document PDF',
      program: 'Programme',
      other: 'Fichier',
    },
    fileOf: 'Fichier {ext}',
    size: {
      b: '{n} o',
      kb: '{n} Ko',
      mb: '{n} Mo',
      gb: '{n} Go',
      tb: '{n} To',
    },
    items: '{n} élément | {n} éléments',
    filtered: '{shown} affichés sur {total}',
    fact: {
      contents: 'Contenu',
      location: 'Emplacement',
      kind: 'Type',
      size: 'Taille',
      modified: 'Modifié le',
    },
    error: {
      missing: 'Aucun dossier à « {subject} ».',
      denied: 'Vous n’avez pas le droit d’ouvrir « {subject} ».',
      unknown: 'Un problème est survenu avec « {subject} ».',
    },
    driveFree: '{free} libres sur {total}',
    pick: {
      title: 'Parcourir un dossier',
      body: 'Choisissez un dossier de cet appareil pour le parcourir ici. Ses fichiers restent sur l’appareil.',
      action: 'Choisir un dossier',
      another: 'Autre dossier…',
    },
    unsupported: {
      title: 'Impossible de parcourir des dossiers ici',
      body: 'Parcourir des dossiers demande l’application de bureau, ou un navigateur basé sur Chromium comme Chrome ou Edge.',
    },
  },
  // @bodyshell:end
  // @bodyshell:if gallery
  gallery: {
    lead: 'Les composants du template, dans le thème en cours. Chacun est un fichier de {folder}, dont le nom figure à droite de son titre.',
    familiesLabel: 'Familles de composants',
    families: {
      controls: 'Contrôles',
      fields: 'Saisie',
      display: 'Affichage',
      navigation: 'Navigation',
      overlays: 'Superpositions',
      // @bodyshell:if agents
      agents: 'IA et agents',
      // @bodyshell:end
      // @bodyshell:if usage
      usage: 'Fournisseurs et quotas',
      // @bodyshell:end
      // @bodyshell:if media
      media: 'Média',
      // @bodyshell:end
    },
  },
  // @bodyshell:end
  // New pages' and components' texts above (create-bodyshell new).
}

export default fr
