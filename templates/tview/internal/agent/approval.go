package agent

import (
	"strings"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
)

// Choices are the answers an approval offers, in the order of its buttons.
var Choices = []Answer{AllowOnce, AllowAlways, Deny}

// ApprovalView draws the card where the agent asks before a tool runs: the tool in its title, the risk on the right
// of its top border, what the call would touch, and the three choices, Allow once, Always allow and Deny. The
// border is in the warning colour, a high risk in the danger colour. The choice under the cursor is drawn as the
// focused row of a list when the card has the focus (focused), else as an inactive one. Each choice's piece names
// its answer, so that a click on it answers.
func ApprovalView(l Look, call ToolCall, width int, choice int, focused bool) []Line {
	t := l.Theme
	sym := t.Sym
	inner := max(4, width-2)
	border := t.Warning
	edge := func(s string) Span { return Span{Text: s, Style: border} }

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
	var top Line
	if risk != "" {
		fill := max(0, inner-5-components.Width(title)-components.Width(risk))
		top = Line{edge(string(sym.TopLeft) + " "), {Text: title, Style: t.Bold},
			edge(" " + strings.Repeat(string(sym.Horizontal), fill) + " "), {Text: risk, Style: riskStyle},
			edge(" " + string(sym.Horizontal) + string(sym.TopRight))}
	} else {
		fill := max(0, inner-2-components.Width(title))
		top = Line{edge(string(sym.TopLeft) + " "), {Text: title, Style: t.Bold},
			edge(" " + strings.Repeat(string(sym.Horizontal), fill) + string(sym.TopRight))}
	}
	row := func(content Line) Line {
		out := Line{edge(string(sym.Vertical)), {Text: " ", Style: t.Text}}
		out = append(out, content...)
		pad := strings.Repeat(" ", max(0, inner-2-content.Width()))
		return append(out, Span{Text: pad + " ", Style: t.Text}, edge(string(sym.Vertical)))
	}

	out := []Line{top}
	if call.Touches != "" {
		out = append(out, row(l.countsIn(l.cut(call.Touches, inner-2))))
	}
	var buttons Line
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
			out = append(out, row(buttons))
			buttons, used = nil, 0
		}
		if used > 0 {
			buttons = append(buttons, Span{Text: "  ", Style: t.Text})
			used += 2
		}
		buttons = append(buttons, Span{Text: label, Style: style, Answer: a})
		used += w
	}
	out = append(out, row(buttons))
	return append(out, line(string(sym.BottomLeft)+strings.Repeat(string(sym.Horizontal), inner)+string(sym.BottomRight), border))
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

// Approval takes the focus and the keys of an approval card while it waits for an answer: ← → (or h l) move between
// the choices and Enter or Space answers with the one under the cursor; y, a and n answer at once. The card itself is
// drawn in the conversation, which reads the choice and the focus from here; a click on a choice there answers too.
// Esc is the page's: it stops the answer.
type Approval struct {
	*tview.Box
	Choice int
	answer func(a Answer)
}

// NewApproval makes the focus of the approvals; answer gets the person's answer.
func NewApproval(answer func(a Answer)) *Approval {
	return &Approval{Box: tview.NewBox(), answer: answer}
}

// UsesUpDown keeps ↑ ↓ on the card: they do not move the focus away from a question that waits.
func (a *Approval) UsesUpDown() bool { return true }

// Draw draws nothing: the card is a part of the conversation.
func (a *Approval) Draw(tcell.Screen) {}

// Answer gives an answer, as a key or a click does.
func (a *Approval) Answer(answer Answer) {
	if a.answer != nil && answer != NoAnswer {
		a.answer(answer)
	}
}

// InputHandler takes ← →, h l, Enter, Space, y, a and n.
func (a *Approval) InputHandler() func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
	return a.WrapInputHandler(func(event *tcell.EventKey, _ func(p tview.Primitive)) {
		switch event.Key() {
		case tcell.KeyLeft:
			a.Choice = max(0, a.Choice-1)
		case tcell.KeyRight:
			a.Choice = min(len(Choices)-1, a.Choice+1)
		case tcell.KeyEnter:
			a.Answer(Choices[a.Choice])
		case tcell.KeyRune:
			switch event.Rune() {
			case 'h':
				a.Choice = max(0, a.Choice-1)
			case 'l':
				a.Choice = min(len(Choices)-1, a.Choice+1)
			case ' ':
				a.Answer(Choices[a.Choice])
			case 'y':
				a.Answer(AllowOnce)
			case 'a':
				a.Answer(AllowAlways)
			case 'n':
				a.Answer(Deny)
			}
		}
	})
}

// MouseHandler takes no click: the conversation, where the card is drawn, takes them.
func (a *Approval) MouseHandler() func(tview.MouseAction, *tcell.EventMouse, func(tview.Primitive)) (bool, tview.Primitive) {
	return func(tview.MouseAction, *tcell.EventMouse, func(tview.Primitive)) (bool, tview.Primitive) {
		return false, nil
	}
}
