package ui

import (
	"fmt"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/theme"
)

// home is the Home page: a welcome, cards about what the template holds, the first steps. It has no control.
type home struct {
	basePage
	title *components.Text
	intro *components.Text
	cards *components.Cards
	start *components.Text
	steps []*components.Text
}

// homeCards are the cards of the Home page, the key of a title and the key of its text: two, so that the page
// fits in 80 × 24 without scrolling.
func homeCards() [][2]string {
	return [][2]string{
		{i18n.Key("home.card.shell"), i18n.Key("home.card.shell.text")},
		{i18n.Key("home.card.theme"), i18n.Key("home.card.theme.text")},
	}
}

// homeSteps are the keys of the first steps.
func homeSteps() []string {
	return []string{i18n.Key("home.step1"), i18n.Key("home.step2")}
}

func newHome(c *Context) *home {
	th := &c.Theme
	h := &home{
		title: components.NewText(th, theme.RoleTitle, ""),
		intro: components.NewText(th, theme.RoleText, ""),
		cards: components.NewCards(th, len(homeCards())),
		start: components.NewText(th, theme.RoleTitle, ""),
	}
	h.body = components.NewScroll(th).Add(h.title).Space().Add(h.intro).Space().Add(h.cards).Space().Add(h.start)
	for i := range homeSteps() {
		step := components.NewText(th, theme.RoleText, "").SetPrefix(fmt.Sprintf("  %d. ", i+1))
		h.steps = append(h.steps, step)
		h.body.Add(step)
	}
	return h
}

func (*home) Title() string { return i18n.Key("page.home") }

func (h *home) Refresh(c *Context) {
	h.title.SetText(c.Tf("home.title", AppName))
	h.intro.SetText(c.T("home.intro"))
	for i, card := range homeCards() {
		h.cards.Card(i).Set(c.T(card[0]), c.T(card[1]))
	}
	h.start.SetText(c.T("home.start"))
	for i, key := range homeSteps() {
		h.steps[i].SetText(c.T(key))
	}
}
