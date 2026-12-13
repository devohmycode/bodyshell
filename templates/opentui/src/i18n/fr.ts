// Every text of the interface in French, with the keys of en.ts.

import type { Messages } from './en.ts';

export const fr: Messages = {
  // The shell
  'shell.pages': 'Pages',
  'shell.tooSmall': 'Le terminal est trop petit ({size} au moins)',
  'shell.notTty': '{app} a besoin d’un terminal interactif.',
  'shell.saveFailed': 'Les réglages n’ont pas pu être enregistrés : {reason}',

  'page.home': 'Accueil',
  // @bodyshell:if agents
  'page.agent': 'Agent',
  // @bodyshell:end
  // @bodyshell:if gallery
  'page.components': 'Composants',
  // @bodyshell:end
  'page.appearance': 'Apparence',
  'page.about': 'À propos',

  'mode.dark': 'sombre',
  'mode.light': 'clair',
  'language.en': 'English',
  'language.fr': 'Français',
  'depth.truecolor': 'truecolor',
  'depth.256': '256 couleurs',
  'depth.16': '16 couleurs',
  'depth.none': 'sans couleur',

  // Key names and what they do, for the status bar and the help
  'key.enter': 'Entrée',
  'key.space': 'Espace',
  'key.esc': 'Échap',
  'key.tab': 'Tab',
  'key.shiftTab': 'Maj+Tab',
  'key.ctrlB': 'Ctrl+B',
  'key.ctrlC': 'Ctrl+C',
  'key.pages': 'PgPréc PgSuiv',
  'key.digits': '1 {ellipsis} 9',
  'key.mouse': 'Souris',
  'hint.move': 'déplacer',
  'hint.open': 'ouvrir',
  'hint.focus': 'zone',
  'hint.pane': 'volet',
  'hint.help': 'aide',
  'hint.quit': 'quitter',
  'hint.change': 'changer',
  'hint.choose': 'choisir',
  'hint.back': 'retour',
  'hint.scroll': 'défiler',
  'hint.tick': 'cocher',
  'hint.typing': 'saisir du texte',
  'hint.submit': 'valider',
  'hint.switch': 'onglet',
  'hint.press': 'appuyer',
  'hint.confirm': 'confirmer',
  'hint.cancel': 'annuler',
  'hint.close': 'fermer',
  'hint.startStop': 'lancer ou arrêter',

  'help.title': 'Touches',
  'help.move': 'se déplacer dans une liste ou entre les réglages',
  'help.change': 'changer la valeur d’un réglage',
  'help.open': 'ouvrir la page, appuyer sur le bouton, cocher la case',
  'help.focus': 'passer du volet au contenu, puis d’une commande à l’autre',
  'help.digits': 'ouvrir la page de ce numéro dans le volet',
  'help.scroll': 'faire défiler la page',
  'help.pane': 'replier ou déplier le volet de navigation',
  'help.back': 'fermer la boîte de dialogue ou l’aide ; sinon revenir au volet',
  'help.help': 'cette aide',
  'help.quit': 'quitter (q seulement hors d’un champ de saisie)',
  'help.mouse': 'un clic ouvre une page ou actionne une commande ; la molette fait défiler',

  // Home
  'home.title': 'Bienvenue dans Bodyshell',
  'home.intro': 'Un point de départ dans le terminal : un en-tête, un volet de navigation, une barre d’état avec les raccourcis, des thèmes et des langues.',
  'home.shellTitle': 'Coque de l’app',
  'home.shellBody': 'En-tête, volet, barre d’état, trois pages.',
  'home.themeTitle': 'Thème réglable',
  'home.themeBody': 'Clair ou sombre, couleurs de repli, anglais et français.',
  'home.settingsTitle': 'Réglages conservés',
  'home.settingsBody': 'settings.toml dans votre dossier de configuration, lu à chaque lancement.',
  'home.start': 'Pour commencer',
  'home.step1': 'Renommez l’app (README, « Renaming the app »).',
  'home.step2': 'Ajoutez vos pages à côté des trois du modèle.',

  // Appearance
  'appearance.theme': 'Thème',
  'appearance.themeHint': 'Couleurs claires ou sombres ; Système suit le fond du terminal.',
  'appearance.language': 'Langue',
  'appearance.languageHint': 'Système suit la langue de l’appareil (LANG). Les textes changent aussitôt.',
  'appearance.symbols': 'Symboles',
  'appearance.symbolsHint': 'ASCII dessine les cadres avec + - | et les coches avec [x], pour les terminaux sans Unicode.',
  'appearance.symbolsForced': 'ASCII pour l’instant : BODYSHELL_ASCII=1 ou un terminal sans UTF-8 le demande.',
  'appearance.colors': 'Couleurs',
  'appearance.colorsHint': 'NO_COLOR coupe les couleurs ; un terminal à 256 ou 16 couleurs reçoit les plus proches.',
  'appearance.depthFrom': '{depth} (d’après {source})',
  'appearance.depthDefault': '{depth} (celles du terminal)',
  'appearance.fileHint': 'BODYSHELL_CONFIG_DIR dirige l’app vers un autre dossier.',
  'appearance.restore': 'Rétablir les valeurs par défaut',
  'appearance.restored': 'Le thème et les symboles ont retrouvé leurs valeurs par défaut.',
  'choice.system': 'Système',
  'choice.dark': 'Sombre',
  'choice.light': 'Clair',
  'choice.unicode': 'Unicode',
  'choice.ascii': 'ASCII',
  'settings.file': 'Fichier de réglages',

  // About
  'about.tagline': 'Une app de terminal sur OpenTUI et React, lancée par Bun.',
  'about.version': 'Version',
  'about.runtime': 'Environnement',
  'about.licence': 'Licence',
  'about.licenceText': 'MIT (LICENSE) ; les bibliothèques gardent la leur (THIRD_PARTY_NOTICES.md).',
  'about.template': 'Modèle',
  'about.templateText': 'opentui, de create-bodyshell',
  // @bodyshell:if agents

  // The Agent page
  'agent.placeholder': 'Écrivez un message',
  'agent.waiting': 'En attente de votre réponse{ellipsis}',
  'key.ctrlJ': 'Ctrl+J',
  'key.end': 'Fin',
  'hint.send': 'envoyer',
  'hint.newLine': 'nouvelle ligne',
  'hint.stop': 'arrêter',
  'hint.conversation': 'conversation',
  'hint.composer': 'message',
  'hint.fold': 'plier',
  'hint.latest': 'dernière ligne',
  'hint.answer': 'répondre',
  'hint.once': 'une fois',
  'hint.always': 'toujours',
  'hint.deny': 'refuser',
  // @bodyshell:end
  // @bodyshell:if component:agent-model

  // The agent components
  'agent.moreLine': '{ellipsis} 1 ligne de plus',
  'agent.moreLines': '{ellipsis} {count} lignes de plus',
  'agent.seconds': '{n} s',
  // @bodyshell:end
  // @bodyshell:if component:approval
  'agent.allowTitle': 'Autoriser {tool} ?',
  'agent.riskLow': 'risque faible',
  'agent.riskMedium': 'risque moyen',
  'agent.riskHigh': 'risque élevé',
  'agent.allowOnce': 'Autoriser une fois',
  'agent.allowAlways': 'Toujours autoriser',
  'agent.deny': 'Refuser',
  // @bodyshell:end
  // @bodyshell:if component:conversation
  'agent.new': 'nouveau',
  // @bodyshell:end
  // @bodyshell:if component:message
  'agent.you': 'Vous',
  'agent.assistant': 'Assistant',
  'agent.stoppedNote': 'Arrêté.',
  'agent.errorNote': 'Erreur : {message}',
  // @bodyshell:end
  // @bodyshell:if component:plan
  'agent.plan': 'Plan {done}/{total}',
  // @bodyshell:end
  // @bodyshell:if component:reasoning
  'agent.thinking': 'Réflexion{ellipsis} {seconds} s',
  'agent.thought': 'Réflexion de {seconds} s',
  // @bodyshell:end
  // @bodyshell:if component:status-line
  'agent.context': '{used} / {limit} ({percent} %)',
  'agent.ready': 'prêt',
  'agent.thinkingState': 'réflexion{ellipsis}',
  'agent.writing': 'écriture{ellipsis}',
  'agent.runningTool': 'outil en cours{ellipsis}',
  'agent.waitingApproval': 'attend votre accord',
  'agent.stopped': 'arrêté',
  'agent.error': 'erreur',
  // @bodyshell:end
  // @bodyshell:if component:tool-call
  'agent.allowedOnce': 'autorisé une fois',
  'agent.alwaysAllowed': 'toujours autorisé',
  'agent.denied': 'refusé',
  // @bodyshell:end
  // @bodyshell:if gallery

  // The Components page
  'gallery.intro': 'Les neuf composants de base, en direct. Tab passe de l’un au suivant.',
  'gallery.lists': 'Listes',
  'gallery.inputs': 'Saisie',
  'gallery.feedback': 'Retours',
  'gallery.list': 'Liste à sélection',
  'gallery.inbox': 'Boîte de réception',
  'gallery.today': 'Aujourd’hui',
  'gallery.upcoming': 'À venir',
  'gallery.someday': 'Un jour',
  'gallery.archive': 'Archives',
  'gallery.opened': 'Ouvert : {item}',
  'gallery.table': 'Tableau',
  'gallery.name': 'Nom',
  'gallery.size': 'Taille',
  'gallery.status': 'État',
  'gallery.kilobytes': '{n} Ko',
  'gallery.synced': 'Synchronisé',
  'gallery.pending': 'En attente',
  'gallery.failed': 'Échec',
  'gallery.field': 'Champ de texte',
  'gallery.fieldPlaceholder': 'Tapez votre nom',
  'gallery.hello': 'Bonjour, {name} !',
  'gallery.checkbox': 'Case à cocher',
  'gallery.checkLabel': 'M’envoyer les notes de version',
  'gallery.progress': 'Barre de progression',
  'gallery.progressHint': '{keys} change la valeur.',
  'gallery.spinner': 'Indicateur d’activité',
  'gallery.working': 'En cours',
  'gallery.stopped': 'À l’arrêt ; {key} le relance.',
  'gallery.notification': 'Notification',
  'gallery.notify': 'Afficher une notification',
  'gallery.notified': 'Enregistré. Cet avis s’en va tout seul.',
  'gallery.dialog': 'Boîte de dialogue',
  'gallery.delete': 'Supprimer le brouillon',
  'gallery.deleteTitle': 'Supprimer le brouillon ?',
  'gallery.deleteBody': 'Le brouillon part pour de bon ; c’est sans retour.',
  'gallery.deleteConfirm': 'Supprimer',
  'gallery.cancel': 'Annuler',
  'gallery.deleted': 'Brouillon supprimé.',
  'gallery.kept': 'Le brouillon est conservé.',
  // @bodyshell:end
};
