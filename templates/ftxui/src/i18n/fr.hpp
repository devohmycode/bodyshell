// The French texts, with the same keys as en.hpp. A text missing here shows in English, and the i18n tests
// list it.
#pragma once

#include <array>

#include "i18n/text.hpp"

namespace app::i18n {

inline constexpr auto fr = std::to_array<Text>({
    // The language's name, in itself
    {"lang.name", "Français"},
    // The shell: pages, header, status bar
    {"page.home", "Accueil"},
    // @bodyshell:if agents
    {"page.agent", "Agent"},
    // @bodyshell:end
    // @bodyshell:if gallery
    {"page.components", "Composants"},
    // @bodyshell:end
    {"page.appearance", "Apparence"},
    {"page.about", "À propos"},
    {"pane.title", "Pages"},
    {"state.dark", "sombre"},
    {"state.light", "clair"},
    {"depth.256", "256 couleurs"},
    {"depth.16", "16 couleurs"},
    {"depth.none", "sans couleur"},
    {"shell.too_small", "Le terminal est trop petit ({size} au moins)"},
    {"settings.save_failed", "Les réglages n'ont pas pu être enregistrés : {error}"},
    {"settings.restored", "Réglages par défaut rétablis"},
    {"settings.file", "Fichier de réglages"},
    {"settings.file.none", "aucun : le système n'a pas de dossier de configuration"},
    {"key.enter", "Entrée"},
    {"key.esc", "Échap"},
    {"key.space", "Espace"},
    {"hint.move", "déplacer"},
    {"hint.change", "changer"},
    {"hint.choose", "choisir"},
    {"hint.open", "ouvrir"},
    {"hint.focus", "focus"},
    {"hint.back", "retour"},
    {"hint.pane", "volet"},
    {"hint.help", "aide"},
    {"hint.quit", "quitter"},
    {"hint.press", "appuyer"},
    {"hint.pick", "prendre"},
    {"hint.scroll", "défiler"},
    {"hint.send", "envoyer"},
    {"hint.tick", "cocher"},
    {"hint.switch", "basculer"},
    {"hint.fill", "remplir"},
    {"hint.toggle", "lancer ou arrêter"},
    {"hint.close", "fermer"},
    {"hint.confirm", "confirmer"},
    {"hint.cancel", "annuler"},

    // The help
    {"help.title", "Touches"},
    {"help.keys.press", "Entrée, Espace"},
    {"help.keys.focus", "Tab, Maj+Tab"},
    {"help.keys.mouse", "Souris"},
    {"help.move", "Se déplacer dans une liste ou entre les réglages"},
    {"help.change", "Changer la valeur d'un réglage"},
    {"help.press", "Ouvrir la page, appuyer sur le bouton, cocher la case"},
    {"help.focus", "Déplacer le focus : volet, contenu, puis chaque contrôle"},
    {"help.number", "Ouvrir la page de ce numéro"},
    {"help.pane", "Replier ou déplier le volet de navigation"},
    {"help.esc", "Fermer le dialogue ou l'aide, sinon revenir au volet"},
    {"help.help", "Cette aide"},
    {"help.quit", "Quitter (q seulement quand aucun champ n'a le focus)"},
    {"help.mouse", "Un clic ouvre une page ou actionne un contrôle ; la molette défile"},
    {"help.close", "Échap ferme cette aide."},

    // Home
    {"home.welcome", "Bienvenue dans {app}"},
    {"home.intro",
     "Un point de départ en terminal : un en-tête, un volet de navigation, une barre d'état avec les "
     "raccourcis, des thèmes et des langues."},
    {"home.card.shell", "Coque de l'application"},
    {"home.card.shell.text", "En-tête, volet, barre d'état, une page par fichier."},
    {"home.card.theme", "Thème réglable"},
    {"home.card.theme.text", "Clair ou sombre, couleurs de repli, anglais et français."},
    {"home.start", "Pour commencer"},
    {"home.step.rename", "Renommez l'application (README, « Renaming the app »)."},
    {"home.step.pages", "Ajoutez vos pages à côté de celles du template (README, « Adding a page »)."},
    {"home.step.verify", "Compilez et lancez ctest après chaque changement."},

    // Appearance
    {"appearance.theme", "Thème"},
    {"choice.system", "Système"},
    {"choice.dark", "Sombre"},
    {"choice.light", "Clair"},
    {"appearance.theme.hint", "Couleurs claires ou sombres ; Système suit le fond du terminal."},
    {"appearance.language", "Langue"},
    {"appearance.language.hint",
     "Système suit la langue de l'appareil (LANG). Les textes changent aussitôt."},
    {"appearance.symbols", "Symboles"},
    {"appearance.symbols.hint",
     "ASCII dessine les cadres avec + - | et les coches avec [x], pour les terminaux sans Unicode."},
    {"appearance.symbols.forced", "ASCII est imposé par BODYSHELL_ASCII ou par une locale sans UTF-8."},
    {"appearance.colours", "Couleurs"},
    {"appearance.depth.colorterm", "truecolor (d'après COLORTERM)"},
    {"appearance.depth.wt_session", "truecolor (d'après WT_SESSION)"},
    {"appearance.depth.term", "256 couleurs (d'après TERM)"},
    {"appearance.depth.no_color", "sans couleur (NO_COLOR)"},
    {"appearance.colours.hint",
     "NO_COLOR coupe les couleurs ; un terminal à 256 ou 16 couleurs reçoit les plus proches."},
    {"appearance.file.hint", "BODYSHELL_CONFIG_DIR dirige l'application vers un autre dossier."},
    {"appearance.restore", "Rétablir les réglages par défaut"},
    {"appearance.restore.title", "Rétablir les réglages par défaut ?"},
    {"appearance.restore.text",
     "Le thème et les symboles reviennent à leur valeur par défaut ; la langue et le volet restent tels quels."},
    {"appearance.restore.confirm", "Rétablir"},
    {"dialog.cancel", "Annuler"},

    // About
    {"about.name", "Nom"},
    {"about.version", "Version"},
    {"about.runtime", "Environnement"},
    {"about.runtime.value", "C++20 ({compiler}) et FTXUI {ftxui}"},
    {"about.terminal", "Terminal"},
    {"about.terminal.unknown", "terminal inconnu"},
    {"about.licences", "Licences"},
    {"about.licences.value", "MIT (LICENSE). FTXUI : MIT (THIRD_PARTY_NOTICES.md)."},
    {"about.made", "Créée à partir du template ftxui de create-bodyshell."},
    // @bodyshell:if gallery

    // Components (the gallery)
    {"gallery.intro",
     "Les neuf composants de base, en direct. Tab passe de l'un à l'autre ; chacun dit les touches qu'il prend."},
    {"gallery.list", "Liste à sélection"},
    {"gallery.list.hint", "{keys} déplacent, Entrée prend."},
    {"gallery.list.title", "Dossiers"},
    {"gallery.folder.inbox", "Boîte de réception"},
    {"gallery.folder.drafts", "Brouillons"},
    {"gallery.folder.sent", "Envoyés"},
    {"gallery.folder.archive", "Archives"},
    {"gallery.folder.trash", "Corbeille"},
    {"gallery.list.picked", "Pris : {folder}"},
    {"gallery.list.none", "Rien de pris pour l'instant."},
    {"gallery.table", "Tableau"},
    {"gallery.table.hint", "{keys} passent d'une ligne à l'autre."},
    {"gallery.table.title", "Fichiers"},
    {"gallery.table.file", "Fichier"},
    {"gallery.table.lines", "Lignes"},
    {"gallery.table.kind", "Type"},
    {"gallery.field", "Champ de texte"},
    {"gallery.field.hint",
     "Tapez, puis Entrée. Tant qu'il a le focus, q et ? s'y tapent aussi ; Échap le quitte."},
    {"gallery.field.title", "Votre nom"},
    {"gallery.field.placeholder", "Tapez votre nom"},
    {"gallery.field.hello", "Bonjour, {name} !"},
    {"gallery.field.empty", "Tapez d'abord un nom."},
    {"gallery.checkbox", "Case à cocher"},
    {"gallery.checkbox.hint", "Espace ou Entrée la coche."},
    {"gallery.checkbox.label", "M'envoyer un résumé chaque semaine"},
    {"gallery.tabs", "Onglets"},
    {"gallery.tabs.hint", "{keys} ouvrent l'onglet d'avant ou d'après."},
    {"gallery.tab.general", "Général"},
    {"gallery.tab.display", "Affichage"},
    {"gallery.tab.advanced", "Avancé"},
    {"gallery.tabs.open", "L'onglet {tab} est ouvert."},
    {"gallery.dialog", "Dialogue"},
    {"gallery.dialog.hint", "Entrée ouvre une confirmation ; Échap ou Annuler garde le brouillon."},
    {"gallery.dialog.button", "Supprimer le brouillon"},
    {"gallery.dialog.title", "Supprimer le brouillon ?"},
    {"gallery.dialog.text", "Le brouillon disparaîtra pour de bon."},
    {"gallery.dialog.confirm", "Supprimer"},
    {"gallery.dialog.done", "Brouillon supprimé"},
    {"gallery.dialog.deleted", "Le brouillon a été supprimé."},
    {"gallery.dialog.kept", "Le brouillon a été gardé."},
    {"gallery.progress", "Barre de progression"},
    {"gallery.progress.hint", "{keys} la changent, Entrée la remplit peu à peu."},
    {"gallery.spinner", "Indicateur d'activité"},
    {"gallery.spinner.hint", "Entrée le lance ou l'arrête."},
    {"gallery.spinner.working", "En cours"},
    {"gallery.spinner.stopped", "Arrêté"},
    {"gallery.toast", "Notification"},
    {"gallery.toast.hint", "Un toast en bas à droite, qui s'en va tout seul au bout de trois secondes."},
    {"gallery.toast.button", "Afficher une notification"},
    {"gallery.toast.text", "Cette notification s'en va toute seule."},
    // @bodyshell:end
    // @bodyshell:if agents

    // Agent (une conversation avec un agent d'IA)
    {"agent.waiting", "En attente de votre réponse"},
    {"agent.placeholder", "Écrivez un message ; la démo joue un échange d'exemple"},
    {"key.page_up_down", "PgPréc PgSuiv"},
    {"key.end", "Fin"},
    {"hint.answer", "répondre"},
    {"hint.once", "une fois"},
    {"hint.always", "toujours"},
    {"hint.deny", "refuser"},
    {"hint.stop", "arrêter"},
    {"hint.conversation", "conversation"},
    {"hint.composer", "saisie"},
    {"hint.new_line", "nouvelle ligne"},
    {"hint.fold", "replier"},
    {"hint.unfold", "déplier"},
    {"hint.follow", "suivre"},
    // @bodyshell:end
    // @bodyshell:if component:message
    {"agent.you", "Vous"},
    {"agent.assistant", "Assistant"},
    // @bodyshell:end
    // @bodyshell:if component:reasoning
    {"agent.thinking", "Réflexion"},
    {"agent.thought", "A réfléchi {seconds} s"},
    // @bodyshell:end
    // @bodyshell:if component:plan
    {"agent.plan", "Plan {done}/{total}"},
    // @bodyshell:end
    // @bodyshell:if component:approval
    {"agent.allow", "Autoriser {tool} ?"},
    {"agent.risk.low", "risque faible"},
    {"agent.risk.medium", "risque moyen"},
    {"agent.risk.high", "risque élevé"},
    {"agent.choice.once", "Autoriser une fois"},
    {"agent.choice.always", "Toujours autoriser"},
    {"agent.choice.deny", "Refuser"},
    // @bodyshell:end
    // @bodyshell:if component:tool-call
    {"agent.note.once", "autorisé une fois"},
    {"agent.note.always", "toujours autorisé"},
    {"agent.note.denied", "refusé"},
    {"agent.more.one", "1 ligne de plus"},
    {"agent.more", "{count} lignes de plus"},
    // @bodyshell:end
    // @bodyshell:if component:conversation
    {"agent.new", "nouveau"},
    // @bodyshell:end
    // @bodyshell:if component:status-line
    {"agent.meter", "{used} / {limit} ({percent} %)"},
    {"agent.state.ready", "prêt"},
    {"agent.state.thinking", "réfléchit"},
    {"agent.state.writing", "écrit"},
    {"agent.state.tool", "lance un outil"},
    {"agent.state.approval", "attend votre accord"},
    {"agent.state.stopped", "arrêté"},
    {"agent.state.error", "erreur"},
    // @bodyshell:end
});

}  // namespace app::i18n
