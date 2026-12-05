#include "env.hpp"

#include <cstdlib>

namespace app {

std::optional<std::string> process_env(std::string_view name) {
  const std::string key(name);
  // std::getenv is standard C++, and nothing in the app changes the environment: MSVC's warning does not apply.
#if defined(_MSC_VER)
#pragma warning(push)
#pragma warning(disable : 4996)
#endif
  const char* value = std::getenv(key.c_str());
#if defined(_MSC_VER)
#pragma warning(pop)
#endif
  if (value == nullptr) {
    return std::nullopt;
  }
  return std::string(value);
}

std::optional<std::string> non_empty(const EnvLookup& env, std::string_view name) {
  std::optional<std::string> value = env(name);
  if (value && value->empty()) {
    return std::nullopt;
  }
  return value;
}

}  // namespace app
