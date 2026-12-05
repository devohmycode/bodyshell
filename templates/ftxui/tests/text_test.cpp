// Text measured in columns: wrapping, cutting, padding.

#include <doctest/doctest.h>

#include <string>
#include <vector>

#include "text.hpp"

using Lines = std::vector<std::string>;

TEST_SUITE("text") {
  TEST_CASE("a text wraps between words") {
    CHECK(app::text::wrap("a header, a navigation pane", 12) == Lines{"a header, a", "navigation", "pane"});
    CHECK(app::text::wrap("one\n\ntwo", 10) == Lines{"one", "", "two"});
    CHECK(app::text::wrap("abcdefghij", 4) == Lines{"abcd", "efgh", "ij"});
    CHECK(app::text::wrap("", 4) == Lines{""});
    CHECK(app::text::wrap("two  spaces", 20) == Lines{"two spaces"});
  }

  TEST_CASE("a text is cut with an ellipsis") {
    CHECK(app::text::truncate("Components", 20, "…") == "Components");
    CHECK(app::text::truncate("Components", 6, "…") == "Compo…");
    CHECK(app::text::truncate("Components", 6, "...") == "Com...");
    CHECK(app::text::truncate("Français", 4, "…") == "Fra…");
  }

  TEST_CASE("width and padding count columns, not bytes") {
    CHECK(app::text::width("Français") == 8);
    CHECK(app::text::width("日本") == 4);
    CHECK(app::text::pad("ab", 4) == "ab  ");
    CHECK(app::text::pad("Thème", 7) == "Thème  ");
    CHECK(app::text::pad("too long", 3) == "too long");
    CHECK(app::text::repeat("─", 3) == "───");
    CHECK(app::text::repeat("x", 0).empty());
  }
}
