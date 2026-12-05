package agent

import (
	"strings"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
)

// Choices are the answers an approval offers, in the order of its buttons.
var Choices = []Answer{AllowOnce, AllowAlways, Deny}

// ApprovalView draws the card where the agent asks before a tool runs: the tool in its title, the risk on the right
// of its top border, what the call would touch, and the three choices, Allow once, Always allow and Deny. The
// border is in the warning colour, a high risk in the danger colour. The choice under the cursor is drawn as the
// focused row of a list when the card has the focus (focused), else as an inactive one.
func ApprovalView(l Look, call ToolCall, width int, choice int, focused bool) []string {
	t := l.Theme
	sym := t.Sym
	inner := max(4, width-2)
	border := t.Warning

	risk := l.T(riskKey(call.Risk))
	riskStyle := t.Muted
	switch call.Risk {
	case RiskMedium:
		riskStyle = t.Warning
	case RiskHigh:
		riskStyle = t.Danger
	}
	title := l.Tf("agent.ask", call.Name)
	room := inner - 5 - components.Width(risk)
	if room < 4 {
		risk, room = "", inner-3
	}
	title = l.cut(title, max(1, room))
	fill := max(0, inner-5-components.Width(title)-components.Width(risk))
	top := border.Render(sym.TopLeft+" ") + t.Bold.Render(title) + border.Render(" "+strings.Repeat(sym.Horizontal, fill)+" ")
	if risk != "" {
		top += riskStyle.Render(risk) + border.Render(" "+sym.Horizontal+sym.TopRight)
	} else {
		top = border.Render(sym.TopLeft+" ") + t.Bold.Render(title) + border.Render(" "+strings.Repeat(sym.Horizontal, max(0, inner-2-components.Width(title)))+sym.TopRight)
	}
	row := func(s string) string {
		return border.Render(sym.Vertical) + " " + components.Pad(s, inner-2) + " " + border.Render(sym.Vertical)
	}

	out := []string{top}
	if call.Touches != "" {
		out = append(out, row(l.countsIn(l.cut(call.Touches, inner-2))))
	}
	var line []string
	used := 0
	for i, a := range Choices {
		label := "[ " + l.cut(l.T(answerKey(a)), inner-6) + " ]"
		style := t.Text
		if i == choice {
			style = t.SelectedBlur
			if focused {
				style = t.Selected
			}
		}
		w := components.Width(label)
		if used > 0 && used+2+w > inner-2 {
			out = append(out, row(strings.Join(line, "  ")))
			line, used = nil, 0
		}
		if used > 0 {
			used += 2
		}
		line = append(line, style.Render(label))
		used += w
	}
	out = append(out, row(strings.Join(line, "  ")))
	return append(out, border.Render(sym.BottomLeft+strings.Repeat(sym.Horizontal, inner)+sym.BottomRight))
}

func riskKey(r Risk) string {
	switch r {
	case RiskHigh:
		return i18n.Key("agent.risk.high")
	case RiskMedium:
		return i18n.Key("agent.risk.medium")
	default:
		return i18n.Key("agent.risk.low")
	}
}

func answerKey(a Answer) string {
	switch a {
	case AllowAlways:
		return i18n.Key("agent.allow_always")
	case Deny:
		return i18n.Key("agent.deny")
	default:
		return i18n.Key("agent.allow_once")
	}
}
