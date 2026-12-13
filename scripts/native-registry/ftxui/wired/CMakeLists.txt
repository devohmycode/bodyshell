# The same app once every item is in, set up as the base item's docs say: cmake/Components.cmake builds the components
# into a library, which the app and a test of every component link. Warnings are errors in the project's own code;
# FTXUI and doctest keep their own flags.
cmake_minimum_required(VERSION 3.25)

project(native_app LANGUAGES CXX)

include(FetchContent)

set(FTXUI_QUIET ON CACHE INTERNAL "")
set(FTXUI_ENABLE_INSTALL OFF CACHE INTERNAL "")
FetchContent_Declare(ftxui
  URL "https://github.com/ArthurSonzogni/FTXUI/archive/refs/tags/v@FTXUI_VERSION@.tar.gz"
  URL_HASH SHA256=@FTXUI_SHA256@
  SYSTEM)
FetchContent_MakeAvailable(ftxui)

set(DOCTEST_WITH_MAIN_IN_STATIC_LIB OFF CACHE INTERNAL "")
set(DOCTEST_NO_INSTALL ON CACHE INTERNAL "")
FetchContent_Declare(doctest
  URL "https://github.com/doctest/doctest/releases/download/v@DOCTEST_VERSION@/doctest-v@DOCTEST_VERSION@.tar.gz"
  URL_HASH SHA256=@DOCTEST_SHA256@
  SYSTEM)
FetchContent_MakeAvailable(doctest)

# Warnings, and warnings as errors, for a target of this project.
function(strict target)
  if(MSVC)
    target_compile_options(${target} PRIVATE /W4 /permissive-)
  else()
    target_compile_options(${target} PRIVATE -Wall -Wextra -Wpedantic $<$<CXX_COMPILER_ID:GNU>:-Wno-maybe-uninitialized>)
  endif()
  set_target_properties(${target} PROPERTIES COMPILE_WARNING_AS_ERROR ON CXX_EXTENSIONS OFF)
endfunction()

include(cmake/Components.cmake)
add_library(components STATIC)
use_components(components)
strict(components)

add_executable(native_app src/main.cpp)
target_link_libraries(native_app PRIVATE components)
strict(native_app)

enable_testing()
add_executable(showcase_test tests/showcase_test.cpp)
target_link_libraries(showcase_test PRIVATE components doctest::doctest)
strict(showcase_test)
add_test(NAME showcase COMMAND showcase_test)
