package agent

import tea "charm.land/bubbletea/v2"

// Source is where the events of the agent's answers come from. The demo's Player is one; to plug a real agent in,
// an app writes its own and gives it to the page in place of the Player. The page calls Send, Answer and Stop, and
// passes every message it gets to Update, which turns the source's own messages into events.
type Source interface {
	// Model is the model's name, on the status line.
	Model() string
	// Send asks for an answer to a message.
	Send(text string) tea.Cmd
	// Answer gives the person's answer to the approval of a call (the page's callback).
	Answer(id string, a Answer) tea.Cmd
	// Stop stops the answer in progress: no event of it comes afterwards.
	Stop() tea.Cmd
	// Update turns a message of the source into the events it carries, and the command that brings the next.
	Update(msg tea.Msg) ([]Event, tea.Cmd)
}

// EventMsg brings one event to the page from outside the source's commands: a source that reads a stream in a
// goroutine sends them with Program.Send.
type EventMsg struct{ Event Event }
