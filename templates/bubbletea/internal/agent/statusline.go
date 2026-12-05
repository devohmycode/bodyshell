package agent

import (
	"fmt"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
)

// StatusLine draws the line under the composer: the model's name, the context used over its limit with a
// percentage, and what the agent is doing. The meter is muted, in the warning colour from 80 % and in the danger
// colour from 95 %; an error is in the danger colour.
func StatusLine(l Look, model string, c Conversation, width int) string {
	t := l.Theme
	sep := " " + t.Sym.Dot + " "
	parts := []string{t.Muted.Render(model)}
	plain := model
	if c.Limit > 0 {
		pct := (c.Used*100 + c.Limit/2) / c.Limit
		meter := fmt.Sprintf("%s / %s (%d%%)", Tokens(c.Used), Tokens(c.Limit), pct)
		style := t.Muted
		switch {
		case pct >= 95:
			style = t.Danger
		case pct >= 80:
			style = t.Warning
		}
		parts = append(parts, style.Render(meter))
		plain += sep + meter
	}
	state := l.T(stateKey(c.State))
	stateStyle := t.Muted
	if c.State == StateError {
		stateStyle = t.Danger
	}
	parts = append(parts, stateStyle.Render(state))
	plain += sep + state
	line := ""
	for i, p := range parts {
		if i > 0 {
			line += t.Muted.Render(sep)
		}
		line += p
	}
	if components.Width(plain) > width {
		return t.Muted.Render(l.cut(plain, width))
	}
	return line
}

func stateKey(s State) string {
	switch s {
	case StateThinking:
		return i18n.Key("agent.state.thinking")
	case StateWriting:
		return i18n.Key("agent.state.writing")
	case StateRunningTool:
		return i18n.Key("agent.state.tool")
	case StateWaitingApproval:
		return i18n.Key("agent.state.approval")
	case StateStopped:
		return i18n.Key("agent.state.stopped")
	case StateError:
		return i18n.Key("agent.state.error")
	default:
		return i18n.Key("agent.state.ready")
	}
}
