# A terminal app in C++ on FTXUI, written by hand as one starts a CMake project: FTXUI fetched at the version the
# registry's items are written for (test-native-registry.sh fills it in from the template), and an app that does
# nothing yet. `create-bodyshell add` reads FTXUI's version from the URL below.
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

add_executable(native_app src/main.cpp)
target_compile_features(native_app PRIVATE cxx_std_20)
target_link_libraries(native_app PRIVATE ftxui::screen)
