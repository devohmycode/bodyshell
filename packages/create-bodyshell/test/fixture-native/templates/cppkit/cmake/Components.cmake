# The components and what they stand on: use_components(<target>) builds them into a target.

get_filename_component(components_root "${CMAKE_CURRENT_LIST_DIR}" DIRECTORY)

set(component_sources
  src/ui.cpp
  # The components, one line each.
  # @bodyshell:if component:badge
  src/components/badge.cpp
  # @bodyshell:end
  # @bodyshell:if component:tag-row
  src/components/tag_row.cpp
  # @bodyshell:end
)

function(use_components target)
  list(TRANSFORM component_sources PREPEND "${components_root}/" OUTPUT_VARIABLE sources)
  target_sources(${target} PRIVATE ${sources})
  target_include_directories(${target} PUBLIC "${components_root}/src")
  target_link_libraries(${target} PUBLIC ftxui::dom)
endfunction()
