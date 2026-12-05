# Bodyshell: a terminal app on FTXUI, in C++20.
#
#   cmake -S . -B build                         configures; the first time, downloads FTXUI and doctest
#   cmake --build build --config Release        builds build/bodyshell (and the tests)
#   ctest --test-dir build -C Release           runs the tests
#
# Warnings are errors in this project's own code; `cmake --compile-no-warning-as-error -S . -B build` lets them
# pass. FTXUI and doctest keep their own flags.
cmake_minimum_required(VERSION 3.25)

project(bodyshell
  VERSION 0.1.0
  DESCRIPTION "FTXUI terminal app template: shell, theme and appearance settings"
  LANGUAGES CXX)

option(BODYSHELL_BUILD_TESTS "Build the tests that CTest runs" ON)

# Ninja and Makefiles build one configuration: Release, unless -DCMAKE_BUILD_TYPE says otherwise. Visual Studio and
# Xcode build the one that --config names.
get_property(multi_config GLOBAL PROPERTY GENERATOR_IS_MULTI_CONFIG)
if(NOT multi_config AND NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release CACHE STRING "Debug, Release, RelWithDebInfo or MinSizeRel" FORCE)
endif()

# For clangd and other tools (Ninja and Makefiles write build/compile_commands.json).
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

# Visual Studio compiles the files of a target one after the other unless told otherwise.
if(MSVC)
  add_compile_options(/MP)
endif()

# ---------------------------------------------------------------- dependencies

include(FetchContent)

# FTXUI, pinned to a release by the hash of its archive. To move to another release, change the version and the
# hash (`cmake -E sha256sum <archive>`), then the version in THIRD_PARTY_NOTICES.md.
set(FTXUI_VERSION 7.0.3)
set(FTXUI_QUIET ON CACHE INTERNAL "")
set(FTXUI_ENABLE_INSTALL OFF CACHE INTERNAL "")
FetchContent_Declare(ftxui
  URL "https://github.com/ArthurSonzogni/FTXUI/archive/refs/tags/v${FTXUI_VERSION}.tar.gz"
  URL_HASH SHA256=e7c62ffe19009759821b4f0f8df7f2a6fb83784c3a9f1477d81f56d3ee723c88
  SYSTEM)
FetchContent_MakeAvailable(ftxui)

# ---------------------------------------------------------------- the app

# Warnings, and warnings as errors, for a target of this project.
function(strict target)
  if(MSVC)
    target_compile_options(${target} PRIVATE /W4 /permissive- /utf-8)
  else()
    # GCC's maybe-uninitialized gives false positives in optimised code (an std::optional of strings reset inside an
    # std::variant visitor, GCC 12 to 15): off for GCC only; Clang and MSVC keep their own checks.
    target_compile_options(${target} PRIVATE -Wall -Wextra -Wpedantic $<$<CXX_COMPILER_ID:GNU>:-Wno-maybe-uninitialized>)
  endif()
  set_target_properties(${target} PROPERTIES COMPILE_WARNING_AS_ERROR ON CXX_EXTENSIONS OFF)
endfunction()

# The palette: src/theme/light.json and src/theme/dark.json, written as a header for src/theme/theme.cpp.
include(cmake/Palette.cmake)
set(generated "${CMAKE_CURRENT_BINARY_DIR}/generated")
generate_palette("${generated}/palette_data.hpp"
  "${CMAKE_CURRENT_SOURCE_DIR}/src/theme/light.json"
  "${CMAKE_CURRENT_SOURCE_DIR}/src/theme/dark.json")

# Everything but main(), so that the tests link the same code as the app.
add_library(app_core STATIC
  src/elements.cpp
  src/env.cpp
  src/settings.cpp
  src/shell.cpp
  src/terminal.cpp
  src/text.cpp
  src/i18n/i18n.cpp
  src/theme/theme.cpp
  # @bodyshell:if agents
  src/agent/approval.cpp
  src/agent/code_block.cpp
  src/agent/composer.cpp
  src/agent/conversation.cpp
  src/agent/demo.cpp
  src/agent/diff.cpp
  src/agent/events.cpp
  src/agent/message.cpp
  src/agent/plan.cpp
  src/agent/reasoning.cpp
  src/agent/rows.cpp
  src/agent/status_line.cpp
  src/agent/streaming.cpp
  src/agent/tool_call.cpp
  # @bodyshell:end
  src/components/button.cpp
  src/components/checkbox.cpp
  src/components/dialog.cpp
  src/components/list.cpp
  src/components/progress.cpp
  src/components/radio.cpp
  src/components/select.cpp
  src/components/spinner.cpp
  src/components/table.cpp
  src/components/tabs.cpp
  src/components/text_field.cpp
  src/components/toast.cpp
  src/pages/about.cpp
  # @bodyshell:if agents
  src/pages/agent.cpp
  # @bodyshell:end
  src/pages/appearance.cpp
  # @bodyshell:if gallery
  src/pages/components.cpp
  # @bodyshell:end
  src/pages/home.cpp
  src/pages/page.cpp)
target_include_directories(app_core PUBLIC src "${generated}")
target_compile_features(app_core PUBLIC cxx_std_20)
target_compile_definitions(app_core PUBLIC
  BODYSHELL_VERSION="${PROJECT_VERSION}"
  BODYSHELL_FTXUI_VERSION="${FTXUI_VERSION}")
target_link_libraries(app_core PUBLIC ftxui::component ftxui::dom ftxui::screen)
strict(app_core)

# The app, at build/bodyshell whatever the generator and the configuration.
add_executable(bodyshell src/main.cpp)
target_link_libraries(bodyshell PRIVATE app_core)
set_target_properties(bodyshell PROPERTIES RUNTIME_OUTPUT_DIRECTORY "$<1:${CMAKE_BINARY_DIR}>")
strict(bodyshell)

# ---------------------------------------------------------------- the tests

if(BODYSHELL_BUILD_TESTS)
  enable_testing()

  # doctest, a test library in one header, pinned the same way.
  set(DOCTEST_VERSION 2.5.3)
  set(DOCTEST_WITH_MAIN_IN_STATIC_LIB OFF CACHE INTERNAL "")
  set(DOCTEST_NO_INSTALL ON CACHE INTERNAL "")
  FetchContent_Declare(doctest
    URL "https://github.com/doctest/doctest/releases/download/v${DOCTEST_VERSION}/doctest-v${DOCTEST_VERSION}.tar.gz"
    URL_HASH SHA256=eb4a39729d091e43d4d593888bf4d145ee9a0f0e13f7404484b6f2fb60d5d50f
    SYSTEM)
  FetchContent_MakeAvailable(doctest)

  # One file per test suite, named after it: tests/shell_test.cpp holds TEST_SUITE("shell").
  set(test_suites
    # @bodyshell:if agents
    agent_components
    agent_events
    agent_page
    # @bodyshell:end
    components
    elements
    # @bodyshell:if gallery
    gallery
    # @bodyshell:end
    i18n
    pages
    settings
    shell
    terminal
    text
    theme)
  set(test_sources tests/main.cpp tests/support.cpp)
  foreach(suite IN LISTS test_suites)
    list(APPEND test_sources "tests/${suite}_test.cpp")
  endforeach()

  add_executable(app_tests ${test_sources})
  target_link_libraries(app_tests PRIVATE app_core doctest::doctest)
  # The i18n tests read the sources to find the texts that nothing uses any more.
  target_compile_definitions(app_tests PRIVATE BODYSHELL_SOURCE_DIR="${CMAKE_CURRENT_SOURCE_DIR}")
  strict(app_tests)

  # CTest runs each suite on its own; a suite that holds no test fails (tests/main.cpp).
  foreach(suite IN LISTS test_suites)
    add_test(NAME ${suite} COMMAND app_tests --test-suite=${suite})
  endforeach()
endif()
