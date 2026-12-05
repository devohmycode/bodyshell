// French messages. Same keys as `en.ts`; the compiler reports a missing or extra key.

import type { MessageSchema } from './index.svelte'

const fr: MessageSchema = {
  common: {
    close: 'Fermer',
    // @bodyshell:if controls
    confirm: 'Confirmer',
    cancel: 'Annuler',
    // @bodyshell:end
  },
  pages: {
    home: 'Accueil',
    // @bodyshell:if gallery
    components: 'Composants',
    // @bodyshell:end
    settings: 'Paramètres',
  },
  nav: {
    label: 'Pages',
    expand: 'Afficher le nom des pages',
    collapse: 'Masquer les noms',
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
    accent: 'Couleur d\'accent',
    customAccent: 'Couleur d\'accent personnalisée',
    font: 'Police de l\'interface',
    systemFont: 'Système',
    fontsListed: '{n} police installée dans la liste | {n} polices installées dans la liste',
    fontsHint: 'Ajouter à la liste les polices installées sur cet appareil',
    listFonts: 'Lister les polices',
    fontsDenied: 'L\'accès aux polices installées a été refusé.',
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
      empty: 'Rien ici',
    },
    number: {
      decrease: 'Diminuer',
      increase: 'Augmenter',
    },
    tags: {
      remove: 'Retirer {tag}',
    },
    rating: {
      value: '{step} sur {max}',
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
    },
  },
  // @bodyshell:end
}

export default fr
