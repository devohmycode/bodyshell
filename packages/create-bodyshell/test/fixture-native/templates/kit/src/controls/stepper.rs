// A number with a minus and a plus button.
use super::button::button;

pub fn stepper(value: i32) -> String {
    format!("{} {value} {}", button("-"), button("+"))
}
