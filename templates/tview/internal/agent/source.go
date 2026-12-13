package agent

// Source is where the events of the agent's answers come from. The demo's Player is one; to plug a real agent in,
// an app writes its own and gives it to the page in place of the Player. The page calls Listen once, then Send,
// Answer and Stop as the person acts; the source brings each event of the answer through the function Listen gave.
// Everything happens in the app's loop: a source that reads a stream in a goroutine brings its events through
// tview's Application.QueueUpdateDraw (the page's context gives it as Queue).
type Source interface {
	// Model is the model's name, on the status line.
	Model() string
	// Listen gives the source the function that applies an event to the page.
	Listen(emit func(Event))
	// Send asks for an answer to a message.
	Send(text string)
	// Answer gives the person's answer to the approval of a call (the page's callback).
	Answer(id string, a Answer)
	// Stop stops the answer in progress: no event of it comes afterwards.
	Stop()
}
