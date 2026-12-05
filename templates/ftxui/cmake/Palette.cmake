# The palette, from the two JSON files that hold it to a C++ header.
#
# src/theme/light.json and src/theme/dark.json give each of the nine colours of a theme in truecolor (under
# "colors", written "#rrggbb") and its nearest of the 256 colours (under "ansi256"). `create-bodyshell tokens` and
# `create-bodyshell verify` read the same two files. generate_palette() writes them as a header that
# src/theme/theme.cpp includes; CMake configures again when one of them changes.

# The nine colours, in the order of the fields of `app::Palette` (src/theme/theme.hpp).
set(PALETTE_NAMES background surface text text-muted accent success warning danger border)

# Writes `output` from the light and the dark palette. A missing or badly written colour stops the configuration.
function(generate_palette output light_json dark_json)
  list(LENGTH PALETTE_NAMES count)
  set(hex_digit "[0-9A-Fa-f]")
  set(text "// Written by cmake/Palette.cmake from src/theme/light.json and src/theme/dark.json: change the colours there.\n")
  string(APPEND text "#pragma once\n\n#include <array>\n#include <cstdint>\n\nnamespace app::palette_data {\n\n")
  string(APPEND text "/// A colour of the palette: its truecolor value (0xRRGGBB) and its nearest of the 256 colours.\n")
  string(APPEND text "struct Entry {\n  std::uint32_t rgb;\n  std::uint8_t ansi256;\n};\n\n")
  foreach(mode IN ITEMS light dark)
    set(file "${${mode}_json}")
    file(READ "${file}" json)
    string(APPEND text "inline constexpr std::array<Entry, ${count}> ${mode} = {{\n")
    foreach(name IN LISTS PALETTE_NAMES)
      string(JSON hex ERROR_VARIABLE error GET "${json}" colors "${name}")
      if(error OR NOT hex MATCHES "^#${hex_digit}${hex_digit}${hex_digit}${hex_digit}${hex_digit}${hex_digit}$")
        message(FATAL_ERROR "${file}: \"colors\" needs \"${name}\" written \"#rrggbb\" (found \"${hex}\")")
      endif()
      string(JSON index ERROR_VARIABLE error GET "${json}" ansi256 "${name}")
      if(error OR NOT index MATCHES "^[0-9]+$" OR index GREATER 255)
        message(FATAL_ERROR "${file}: \"ansi256\" needs \"${name}\" as a number from 0 to 255 (found \"${index}\")")
      endif()
      string(SUBSTRING "${hex}" 1 6 rgb)
      string(APPEND text "    {0x${rgb}, ${index}},  // ${name}\n")
    endforeach()
    string(APPEND text "}};\n\n")
  endforeach()
  string(APPEND text "}  // namespace app::palette_data\n")
  # Written only when it changed, so that a new configuration does not rebuild the theme for nothing.
  file(CONFIGURE OUTPUT "${output}" CONTENT "${text}" @ONLY)
  set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS "${light_json}" "${dark_json}")
endfunction()
