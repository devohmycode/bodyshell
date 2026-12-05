//! The artifacts written on the first launch (and again by the gallery's "Reset" of the examples), so the gallery is
//! not empty: an example of each kind, the page that tried the preview out, and the Markdown and code the
//! demonstration had before, in the interface's language at the time. Demonstration content: the names, figures and
//! texts are made up. Each page comes with its gallery tile (`thumbs/*.png`, and `thumbs/fr/*.png` for the French
//! pages, taken in Chromium as the preview shows it).

use super::{Kind, YOU};
use crate::i18n::{localized, tr};

/// A page's tile in the interface's language (`thumbs/` in English, `thumbs/fr/` in French).
macro_rules! thumb {
    ($name:literal) => {
        localized(&include_bytes!(concat!("thumbs/", $name, ".png"))[..], &include_bytes!(concat!("thumbs/fr/", $name, ".png"))[..])
    };
}

/// The demonstration's folders as the first versions of the app named them (in French): writing the demonstration
/// again puts them in the trash, so an older gallery does not show the examples twice.
pub const OLD_IDS: [&str; 9] = [
    "demo-page-accueil-lumen",
    "demo-budget-equipe",
    "demo-retrospective-sprint",
    "demo-guide-accueil",
    "demo-plan-de-migration",
    "demo-revue-du-trimestre",
    "demo-tableau-de-bord-ventes",
    "demo-maquette-accueil",
    "demo-notes-de-version",
];

/// One artifact of the demonstration.
pub struct Seed {
    /// Its folder's name (fixed, so writing the demonstration again replaces it).
    pub id: &'static str,
    pub title: &'static str,
    pub kind: Kind,
    pub lang: &'static str,
    pub by: &'static str,
    /// Each version (the oldest first): its author and its text.
    pub versions: Vec<(&'static str, String)>,
    pub assets: &'static [(&'static str, &'static [u8])],
    /// How long ago its newest version was written, in minutes.
    pub age_minutes: u64,
    /// Its gallery tile (a PNG), for a page.
    pub thumb: Option<&'static [u8]>,
}

pub fn seeds() -> Vec<Seed> {
    let starter = |kind: Kind| kind.starter().map(|s| (s.html.to_string(), s.assets)).unwrap_or_default();
    let (document, document_assets) = starter(Kind::Document);
    let (slides, _) = starter(Kind::Slides);
    let (design, _) = starter(Kind::Design);
    let (data, _) = starter(Kind::Data);
    let (sheet, _) = starter(Kind::Sheet);
    let (board, _) = starter(Kind::Whiteboard);
    vec![
        Seed { id: "demo-lumen-home-page", title: tr("Lumen home page"), kind: Kind::Design, lang: "html", by: "Claude", versions: vec![("Claude", localized(LUMEN, LUMEN_FR).to_string())], assets: LUMEN_ASSETS, age_minutes: 10, thumb: Some(thumb!("demo-lumen-home-page")) },
        Seed { id: "demo-team-budget", title: tr("Team budget"), kind: Kind::Sheet, lang: "html", by: "Claude", versions: vec![("Claude", sheet)], assets: &[], age_minutes: 15, thumb: Some(thumb!("demo-team-budget")) },
        Seed {
            id: "demo-sprint-retrospective",
            title: tr("Sprint 14 retrospective"),
            kind: Kind::Whiteboard,
            lang: "html",
            by: YOU,
            versions: vec![(YOU, board)],
            assets: &[],
            age_minutes: 30,
            thumb: Some(thumb!("demo-sprint-retrospective")),
        },
        Seed { id: "demo-onboarding-guide", title: tr("Team onboarding guide"), kind: Kind::Document, lang: "html", by: "Claude", versions: vec![("Claude", document)], assets: document_assets, age_minutes: 25, thumb: Some(thumb!("demo-onboarding-guide")) },
        Seed {
            id: "demo-migration-plan",
            title: tr("Migration plan"),
            kind: Kind::Markdown,
            lang: "markdown",
            by: "Claude",
            versions: vec![("Claude", localized(PLAN_V1, PLAN_V1_FR).to_string()), ("Claude", localized(PLAN_V2, PLAN_V2_FR).to_string()), (YOU, localized(PLAN_V3, PLAN_V3_FR).to_string())],
            assets: &[],
            age_minutes: 40,
            thumb: None,
        },
        Seed { id: "demo-quarterly-review", title: tr("Quarterly review"), kind: Kind::Slides, lang: "html", by: "Claude", versions: vec![("Claude", slides)], assets: &[], age_minutes: 120, thumb: Some(thumb!("demo-quarterly-review")) },
        Seed { id: "demo-sales-dashboard", title: tr("Sales dashboard"), kind: Kind::Data, lang: "html", by: "Codex", versions: vec![("Codex", data)], assets: &[], age_minutes: 190, thumb: Some(thumb!("demo-sales-dashboard")) },
        Seed { id: "demo-client-rs", title: tr("client.rs (excerpt)"), kind: Kind::Code, lang: "rust", by: "Claude", versions: vec![("Claude", CODE.to_string())], assets: &[], age_minutes: 300, thumb: None },
        Seed { id: "demo-home-mock-up", title: tr("Home screen mock-up"), kind: Kind::Design, lang: "html", by: "Claude", versions: vec![("Claude", design)], assets: &[], age_minutes: 26 * 60, thumb: Some(thumb!("demo-home-mock-up")) },
        Seed { id: "demo-release-notes", title: tr("Release notes"), kind: Kind::Markdown, lang: "markdown", by: "Codex", versions: vec![("Codex", localized(NOTES, NOTES_FR).to_string())], assets: &[], age_minutes: 50 * 60, thumb: None },
    ]
}

/// The page that tried the preview out: modern CSS, a script, the keyboard, an attachment, a message to the app, an
/// outside link.
const LUMEN: &str = include_str!("starters/lumen.html");
const LUMEN_FR: &str = include_str!("starters/fr/lumen.html");

const LUMEN_ASSETS: &[(&str, &[u8])] = &[("logo.svg", LUMEN_LOGO.as_bytes())];

/// (kept in the code rather than in an `.svg` file, which some shared folders stamp with metadata)
const LUMEN_LOGO: &str = r##"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="9" fill="#fff"/><g stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M24 4v6M24 38v6M4 24h6M38 24h6M9.9 9.9l4.2 4.2M33.9 33.9l4.2 4.2M9.9 38.1l4.2-4.2M33.9 14.1l4.2-4.2"/></g></svg>"##;

const PLAN_V1: &str = "# Migration plan\n\nMove the payments module to the new API.\n\n## Steps\n\n- Replace the HTTP client\n- Update the webhooks\n";

const PLAN_V2: &str = "# Migration plan\n\nMove the payments module to the **new API v2**, with no downtime for customers.\n\n## Steps\n\n1. Replace the HTTP client with `PaymentsClient`\n2. Update the webhooks (`v2` signature)\n3. Write the integration tests\n\n## Risks\n\n- Payments in flight during the switch\n- The old account's API keys\n";

const PLAN_V3: &str = "# Migration plan\n\nMove the payments module to the **new API v2**, with no downtime for customers.\n\n## Steps\n\n- [x] Replace the HTTP client with `PaymentsClient`\n- [x] Update the webhooks (`v2` signature)\n- [ ] Write the integration tests\n- [ ] Switch 10% of the traffic, then all of it\n\n## Risks\n\n- Payments in flight during the switch\n- The old account's API keys\n\n> Reviewed by the team on 1 December.\n\n```bash\ncargo test -p payments\n```\n";

const NOTES: &str = "# Release notes 2.4\n\n## New\n\n- Payments through the new API v2\n- Receipts sent by email\n\n## Fixes\n\n- Partial refunds finally show in the history\n";

const PLAN_V1_FR: &str = "# Plan de migration\n\nPasser le module de paiement à la nouvelle API.\n\n## Étapes\n\n- Remplacer le client HTTP\n- Adapter les webhooks\n";

const PLAN_V2_FR: &str = "# Plan de migration\n\nPasser le module de paiement à la **nouvelle API v2**, sans coupure pour les clients.\n\n## Étapes\n\n1. Remplacer le client HTTP par `PaymentsClient`\n2. Adapter les webhooks (signature `v2`)\n3. Écrire les tests d'intégration\n\n## Risques\n\n- Les paiements en cours pendant la bascule\n- Les clés d'API de l'ancien compte\n";

const PLAN_V3_FR: &str = "# Plan de migration\n\nPasser le module de paiement à la **nouvelle API v2**, sans coupure pour les clients.\n\n## Étapes\n\n- [x] Remplacer le client HTTP par `PaymentsClient`\n- [x] Adapter les webhooks (signature `v2`)\n- [ ] Écrire les tests d'intégration\n- [ ] Basculer 10 % du trafic, puis tout\n\n## Risques\n\n- Les paiements en cours pendant la bascule\n- Les clés d'API de l'ancien compte\n\n> Relu par l'équipe le 1er décembre.\n\n```bash\ncargo test -p payments\n```\n";

const NOTES_FR: &str = "# Notes de version 2.4\n\n## Nouveautés\n\n- Paiements par la nouvelle API v2\n- Reçus envoyés par courriel\n\n## Corrections\n\n- Les remboursements partiels s'affichent enfin dans l'historique\n";

const CODE: &str = "pub struct PaymentsClient {\n    http: reqwest::Client,\n    key: String,\n}\n\nimpl PaymentsClient {\n    pub async fn charge(&self, cents: u64, card: &str) -> Result<Charge> {\n        let body = json!({ \"amount\": cents, \"source\": card });\n        let res = self.http.post(API_V2).bearer_auth(&self.key).json(&body).send().await?;\n        Ok(res.error_for_status()?.json().await?)\n    }\n}\n";
