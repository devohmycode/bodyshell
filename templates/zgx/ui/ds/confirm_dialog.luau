-- A confirm dialog: a dialog (ds/dialog) that asks before an action, with
-- nothing of the caller's in it, only its words and its buttons. A
-- destructive one (`tone = "danger"`) has its confirm in the danger colour
-- and its focus starting on Cancel, so Enter can't take it by accident;
-- `confirm_text` makes the person type a word (the branch's name) first.
-- Escape, Cancel and a click outside cancel it.
--
--   ConfirmDialog { open = state, title = "Discard 3 changes?", body = "…",
--     tone = "danger", confirm = { label = "Discard", on_click = … } }

local dialog = require("@self/dialog")

export type ConfirmDialogProps = {
	open: State<boolean>,
	title: string | Message | () -> string,
	body: (string | Message | () -> string)?,
	tone: ("default" | "danger")?,
	size: ("sm" | "md" | "lg")?,
	confirm: dialog.Action,
	cancel: (string | Message)?,
	-- A word to type before the confirm will go.
	confirm_text: string?,
}

return ui.component(function(props: ConfirmDialogProps): Node
	return dialog.Dialog {
		open = props.open,
		title = props.title,
		body = props.body,
		tone = props.tone,
		size = props.size,
		confirm = props.confirm,
		cancel = props.cancel,
		confirm_text = props.confirm_text,
	}
end)
