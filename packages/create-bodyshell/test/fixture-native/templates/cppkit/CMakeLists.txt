# Cpp Kit: a tiny C++ app on FTXUI, for the tool's tests.
cmake_minimum_required(VERSION 3.25)
project(cpp_kit LANGUAGES CXX)

include(FetchContent)
# FTXUI, by its release's archive (FetchContent_Declare(other) is not it).
set(FTXUI_VERSION 7.0.3)
FetchContent_Declare(ftxui
  URL "https://github.com/ArthurSonzogni/FTXUI/archive/refs/tags/v${FTXUI_VERSION}.tar.gz")
FetchContent_MakeAvailable(ftxui)

include(cmake/Components.cmake)
add_executable(cpp_kit src/main.cpp)
use_components(cpp_kit)
