// The gallery: every control once.
pub fn gallery() {
    // @bodyshell-example button
    let _ = crate::controls::button::button("Press");
    // @bodyshell-example-end
    // @bodyshell-example slider
    let _ = crate::controls::slider::slider(0.5);
    // @bodyshell-example-end
    // @bodyshell-example stepper
    let _ = crate::controls::stepper::stepper(1);
    // @bodyshell-example-end
}
