// The environment variables, behind a function that the tests replace.
#pragma once

#include <functional>
#include <optional>
#include <string>
#include <string_view>

namespace app {

/// What a variable of an environment holds, if it is set. The settings and the terminal read the environment
/// through one of these: `process_env` for the app, a table for the tests.
using EnvLookup = std::function<std::optional<std::string>(std::string_view name)>;

/// The environment of this process.
[[nodiscard]] std::optional<std::string> process_env(std::string_view name);

/// What a variable holds when it is set and not empty.
[[nodiscard]] std::optional<std::string> non_empty(const EnvLookup& env, std::string_view name);

}  // namespace app
