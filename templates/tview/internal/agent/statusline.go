package agent

import (
	"fmt"

	"bodyshell/internal/i18n"
)

// StatusLine draws the line under the composer: the model's name, the context used over its limit with a
// percentage, and what the agent is doing. The meter is muted, in the warning colour from 80 % and in the danger
// colour from 95 %; an error is in the danger colour. A line too long for the width is cut, all muted.
func StatusLine(l Look, model string, c Conversation, width int) Line {
	t := l.Theme
	sep := Span{Text: " " + t.Sym.Dot + " ", Style: t.Muted}
	out := Line{{Text: model, Style: t.Muted}}
	if c.Limit > 0 {
		pct := (c.Used*100 + c.Limit/2) / c.Limit
		style := t.Muted
		switch {
		case pct >= 95:
			style = t.Danger
		case pct >= 80:
			style = t.Warning
		}
		out = append(out, sep, Span{Text: fmt.Sprintf("%s / %s (%d%%)", Tokens(c.Used), Tokens(c.Limit), pct), Style: style})
	}
	stateStyle := t.Muted
	if c.State == StateError {
		stateStyle = t.Danger
	}
	out = append(out, sep, Span{Text: l.T(stateKey(c.State)), Style: stateStyle})
	if out.Width() > width {
		return line(l.cut(out.String(), width), t.Muted)
	}
	return out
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
