# The components and what they stand on: the palette and the styles drawn with it, the Unicode and ASCII symbols,
# text measured in terminal columns, the elements they draw with and the translations, then the sources of each
# component, one line each. use_components(<target>) builds them into a target of the project:
#
#   include(cmake/Components.cmake)
#   add_executable(app src/main.cpp)
#   use_components(app)
#
# The target gets the sources, the folder src and the palette's header to include, C++20, the sources read as UTF-8 by
# MSVC, and FTXUI's libraries, which the project fetches (FetchContent) or finds before.

include("${CMAKE_CURRENT_LIST_DIR}/Palette.cmake")

# The project's folder, which the sources are relative to.
get_filename_component(components_root "${CMAKE_CURRENT_LIST_DIR}" DIRECTORY)

set(component_sources
  src/elements.cpp
  src/text.cpp
  src/i18n/i18n.cpp
  src/theme/theme.cpp
  # The components, one line each.
  # @bodyshell:if component:button
  src/components/button.cpp
  # @bodyshell:end
  # @bodyshell:if component:checkbox
  src/components/checkbox.cpp
  # @bodyshell:end
  # @bodyshell:if component:dialog
  src/components/dialog.cpp
  # @bodyshell:end
  # @bodyshell:if component:list
  src/components/list.cpp
  # @bodyshell:end
  # @bodyshell:if component:progress-bar
  src/components/progress.cpp
  # @bodyshell:end
  # @bodyshell:if component:radio-group
  src/components/radio.cpp
  # @bodyshell:end
  # @bodyshell:if component:select
  src/components/select.cpp
  # @bodyshell:end
  # @bodyshell:if component:spinner
  src/components/spinner.cpp
  # @bodyshell:end
  # @bodyshell:if component:table
  src/components/table.cpp
  # @bodyshell:end
  # @bodyshell:if component:tabs
  src/components/tabs.cpp
  # @bodyshell:end
  # @bodyshell:if component:text-field
  src/components/text_field.cpp
  # @bodyshell:end
  # @bodyshell:if component:toast
  src/components/toast.cpp
  # @bodyshell:end
  # @bodyshell:if component:agent-model
  src/agent/events.cpp
  src/agent/rows.cpp
  # @bodyshell:end
  # @bodyshell:if component:agent-demo
  src/agent/demo.cpp
  # @bodyshell:end
  # @bodyshell:if component:approval
  src/agent/approval.cpp
  # @bodyshell:end
  # @bodyshell:if component:code-block
  src/agent/code_block.cpp
  # @bodyshell:end
  # @bodyshell:if component:composer
  src/agent/composer.cpp
  # @bodyshell:end
  # @bodyshell:if component:diff
  src/agent/diff.cpp
  # @bodyshell:end
  # @bodyshell:if component:plan
  src/agent/plan.cpp
  # @bodyshell:end
  # @bodyshell:if component:reasoning
  src/agent/reasoning.cpp
  # @bodyshell:end
  # @bodyshell:if component:status-line
  src/agent/status_line.cpp
  # @bodyshell:end
  # @bodyshell:if component:streaming
  src/agent/streaming.cpp
  # @bodyshell:end
  # @bodyshell:if component:tool-call
  src/agent/tool_call.cpp
  # @bodyshell:end
  # @bodyshell:if component:message
  src/agent/message.cpp
  # @bodyshell:end
  # @bodyshell:if component:conversation
  src/agent/conversation.cpp
  # @bodyshell:end
)

# Builds the components into `target`: their sources, the palette's header written from src/theme/light.json and
# src/theme/dark.json, and what their code needs.
function(use_components target)
  set(generated "${CMAKE_CURRENT_BINARY_DIR}/generated")
  generate_palette("${generated}/palette_data.hpp"
    "${components_root}/src/theme/light.json"
    "${components_root}/src/theme/dark.json")
  list(TRANSFORM component_sources PREPEND "${components_root}/" OUTPUT_VARIABLE sources)
  target_sources(${target} PRIVATE ${sources})
  target_include_directories(${target} PUBLIC "${components_root}/src" "${generated}")
  target_compile_features(${target} PUBLIC cxx_std_20)
  # The texts and the symbols are written in UTF-8, which MSVC reads only when told.
  target_compile_options(${target} PUBLIC $<$<CXX_COMPILER_ID:MSVC>:/utf-8>)
  target_link_libraries(${target} PUBLIC ftxui::component ftxui::dom ftxui::screen)
endfunction()
