//! The status line under the composer: the model's name, the context used over its limit with a percentage, and what
//! the agent is doing. The context meter is muted, in the warning colour from 80 % and the danger colour from 95 %.

use ratatui::text::{Line, Span};

use super::events::{Activity, Conversation};
use super::{gap, tokens};
use crate::i18n::{tr, tr_with};
use crate::theme::Theme;

/// What the agent is doing, in words.
pub fn activity(activity: Activity, t: &Theme) -> String {
    let going = |text: &str| format!("{text}{}", t.sym.ellipsis);
    match activity {
        Activity::Ready => tr("ready").to_string(),
        Activity::Thinking => going(tr("thinking")),
        Activity::Writing => going(tr("writing")),
        Activity::RunningTool => going(tr("running a tool")),
        Activity::WaitingApproval => tr("waiting for approval").to_string(),
        Activity::Stopped => tr("stopped").to_string(),
        Activity::Error => tr("error").to_string(),
    }
}

/// How full the context is, in percent of its limit.
pub fn percent(used: u64, limit: u64) -> u64 {
    (used * 100).checked_div(limit).unwrap_or(0)
}

pub fn line(conversation: &Conversation, t: &Theme) -> Line<'static> {
    let c = conversation;
    let pct = percent(c.used, c.limit);
    let meter = tr_with("{used} / {limit} ({percent}%)", &[("used", &tokens(c.used)), ("limit", &tokens(c.limit)), ("percent", &pct)]);
    let meter_style = match pct {
        95.. => t.danger(),
        80.. => t.warning(),
        _ => t.muted(),
    };
    let state_style = match c.activity {
        Activity::WaitingApproval => t.warning(),
        Activity::Error => t.danger(),
        _ => t.muted(),
    };
    let dot = || Span::styled(format!(" {} ", t.sym.dot), t.muted());
    Line::from(vec![
        gap(2),
        Span::styled(c.model.clone(), t.muted()),
        dot(),
        Span::styled(meter, meter_style),
        dot(),
        Span::styled(activity(c.activity, t), state_style),
    ])
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::testing::{ascii, unicode};

    fn conversation(used: u64, activity: Activity) -> Conversation {
        Conversation { used, activity, ..Conversation::new("demo-model", 200_000) }
    }

    #[test]
    fn the_line_names_the_model_the_context_and_the_state() {
        let t = unicode();
        assert_eq!(line(&conversation(12_400, Activity::WaitingApproval), &t).to_string(), "  demo-model · 12.4k / 200k (6%) · waiting for approval");
        assert_eq!(line(&conversation(18_200, Activity::Writing), &t).to_string(), "  demo-model · 18.2k / 200k (9%) · writing…");
        let t = ascii();
        assert_eq!(line(&conversation(0, Activity::Ready), &t).to_string(), "  demo-model - 0 / 200k (0%) - ready");
        assert_eq!(activity(Activity::RunningTool, &t), "running a tool...");
    }

    #[test]
    fn the_meter_warns_from_80_and_alarms_from_95_percent() {
        let t = unicode();
        let style = |used| line(&conversation(used, Activity::Ready), &t).spans[3].style;
        assert_eq!(style(100_000), t.muted());
        assert_eq!(style(160_000), t.warning());
        assert_eq!(style(190_000), t.danger());
    }
}
