// A value within a range, by steps.
use num_traits::clamp;

pub fn slider(value: f32) -> f32 {
    clamp(value, 0.0, 1.0)
}
