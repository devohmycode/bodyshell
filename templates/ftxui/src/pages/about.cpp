// The About page: name, version, runtime, terminal, settings file, licences.

#include <string>
#include <utility>
#include <vector>

#include "app_info.hpp"
#include "pages/page.hpp"
#include "shell.hpp"

namespace app {

namespace {

class AboutPage : public Page {
 public:
  explicit AboutPage(Shell& shell) : Page(shell, PageId::About) {}

  i18n::Key title() const override { return "page.about"; }
  Doc body(int width) override;
};

Doc AboutPage::body(int width) {
  const Theme& t = theme();
  const std::string& terminal = shell_.env().terminal;
  const std::vector<std::pair<std::string, std::string>> rows{
      {tr("about.name"), std::string(kAppName)},
      {tr("about.version"), std::string(kAppVersion)},
      {tr("about.runtime"), tr("about.runtime.value", {{"compiler", compiler()}, {"ftxui", kFtxuiVersion}})},
      {tr("about.terminal"), (terminal.empty() ? tr("about.terminal.unknown") : terminal) + ", " + shell_.depth_name()},
      {tr("settings.file"), shell_.settings_file()},
      {tr("about.licences"), tr("about.licences.value")},
  };
  std::vector<std::string> labels;
  for (const auto& [label, value] : rows) {
    labels.push_back(label);
  }
  const int label_columns = layout::label_width(labels, width);

  Doc doc;
  doc.add(layout::heading(tr("page.about"), t));
  doc.blank();
  for (const auto& [label, value] : rows) {
    doc.add(layout::text_setting(t, width, label_columns, label, value));
  }
  doc.blank();
  doc.add(layout::paragraph(tr("about.made"), t.muted(), width));
  return doc;
}

}  // namespace

std::shared_ptr<Page> about_page(Shell& shell) {
  return std::make_shared<AboutPage>(shell);
}

}  // namespace app
