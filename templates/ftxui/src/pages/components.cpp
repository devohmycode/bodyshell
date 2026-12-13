// The Components page (module `gallery`): the nine base components, live, each with the keys it takes. Handy
// while building; remove the module before shipping (`--without gallery`, or delete this file and its lines).

#include <algorithm>
#include <cstddef>
#include <memory>
#include <optional>
#include <string>
#include <string_view>
#include <vector>

#include "components/button.hpp"
#include "components/checkbox.hpp"
#include "components/list.hpp"
#include "components/progress.hpp"
#include "components/spinner.hpp"
#include "components/table.hpp"
#include "components/tabs.hpp"
#include "components/text_field.hpp"
#include "elements.hpp"
#include "pages/page.hpp"
#include "shell.hpp"

namespace app {

namespace {

constexpr i18n::Key kFolders[] = {"gallery.folder.inbox", "gallery.folder.drafts", "gallery.folder.sent",
                                  "gallery.folder.archive", "gallery.folder.trash"};
constexpr i18n::Key kTabs[] = {"gallery.tab.general", "gallery.tab.display", "gallery.tab.advanced"};

/// The controls of the page, in Tab order.
enum Controls { kList, kTable, kField, kCheck, kTabBar, kDelete, kProgress, kSpinner, kNotify };

class ComponentsPage : public Page {
 public:
  explicit ComponentsPage(Shell& shell);

  i18n::Key title() const override { return "page.components"; }
  Doc body(int width) override;
  bool tick() override;

 private:
  /// A component's heading and the keys it takes.
  void section(Doc& doc, int width, std::string_view title, std::string_view hint) const;
  /// Greets the name typed in the text field.
  void greet();
  /// Asks before deleting the draft.
  void ask_to_delete();

  std::shared_ptr<components::SelectList> list_;
  /// The folder Enter picked in the list.
  std::optional<int> picked_;
  std::shared_ptr<components::DataTable> table_;
  std::shared_ptr<components::TextField> field_;
  std::shared_ptr<components::Checkbox> check_;
  std::shared_ptr<components::TabBar> tabs_;
  std::shared_ptr<components::Button> delete_;
  /// The dialog's last answer: whether the draft was deleted.
  std::optional<bool> deleted_;
  std::shared_ptr<components::Progress> progress_;
  std::shared_ptr<components::Spinner> spinner_;
  std::shared_ptr<components::Button> notify_;
};

ComponentsPage::ComponentsPage(Shell& shell) : Page(shell, PageId::Components) {
  const Theme& t = shell.theme();
  const auto now = [this] { return shell_.now(); };
  list_ = std::make_shared<components::SelectList>(t, [this](int row) { picked_ = row; });
  table_ = std::make_shared<components::DataTable>(t);
  // a file, its lines and its kind: names that need no translation
  table_->rows = {{"src/main.cpp", "70", "C++"},
                  {"src/shell.cpp", "620", "C++"},
                  {"CMakeLists.txt", "130", "CMake"},
                  {"README.md", "240", "Markdown"}};
  field_ = std::make_shared<components::TextField>(t, [this] { greet(); });
  check_ = std::make_shared<components::Checkbox>(t);
  tabs_ = std::make_shared<components::TabBar>(t);
  delete_ = std::make_shared<components::Button>(t, [this] { ask_to_delete(); });
  progress_ = std::make_shared<components::Progress>(t, now);
  spinner_ = std::make_shared<components::Spinner>(t, now);
  notify_ = std::make_shared<components::Button>(t, [this] {
    shell_.notify(tr("gallery.toast.text"), components::ToastKind::Success);
  });
  add(ControlKind::List, list_);
  add(ControlKind::Table, table_);
  add(ControlKind::Field, field_);
  add(ControlKind::Check, check_);
  add(ControlKind::Tabs, tabs_);
  add(ControlKind::Button, delete_);
  add(ControlKind::Progress, progress_);
  add(ControlKind::Toggle, spinner_);
  add(ControlKind::Button, notify_);
}

bool ComponentsPage::tick() {
  progress_->tick();
  return progress_->running() || spinner_->turning();
}

void ComponentsPage::greet() {
  std::string_view name = field_->value;
  while (!name.empty() && name.front() == ' ') {
    name.remove_prefix(1);
  }
  while (!name.empty() && name.back() == ' ') {
    name.remove_suffix(1);
  }
  if (name.empty()) {
    shell_.notify(tr("gallery.field.empty"), components::ToastKind::Danger);
    return;
  }
  shell_.notify(tr("gallery.field.hello", {{"name", name}}), components::ToastKind::Success);
  field_->clear();
}

void ComponentsPage::ask_to_delete() {
  // @bodyshell-example dialog
  shell_.confirm({.title = tr("gallery.dialog.title"),
                  .message = tr("gallery.dialog.text"),
                  .confirm = tr("gallery.dialog.confirm"),
                  .cancel = tr("dialog.cancel")},
                 true, [this](bool confirmed) {
                   deleted_ = confirmed;
                   if (confirmed) {
                     shell_.notify(tr("gallery.dialog.done"), components::ToastKind::Success);
                   }
                 });
  // @bodyshell-example-end
}

void ComponentsPage::section(Doc& doc, int width, std::string_view title, std::string_view hint) const {
  doc.blank();
  doc.add(layout::heading(title, theme()));
  doc.add(layout::paragraph(hint, theme().muted(), width));
}

Doc ComponentsPage::body(int width) {
  const Theme& t = theme();
  const Symbols& sym = *t.sym;
  Doc doc;
  doc.add(layout::heading(tr("page.components"), t));
  doc.blank();
  doc.add(layout::paragraph(tr("gallery.intro"), t.text(), width));

  section(doc, width, tr("gallery.list"), tr("gallery.list.hint", {{"keys", sym.up_down}}));
  // @bodyshell-example list
  list_->title = tr("gallery.list.title");
  list_->items.clear();
  for (const i18n::Key folder : kFolders) {
    list_->items.push_back(tr(folder));
  }
  list_->width = std::min(width, 32);
  doc.add(ftxui::vbox({
              list_->Render(),
              picked_ ? styled(tr("gallery.list.picked",
                                  {{"folder", list_->items[static_cast<std::size_t>(*picked_)]}}),
                               t.text())
                      : styled(tr("gallery.list.none"), t.muted()),
          }),
          kList);
  // @bodyshell-example-end

  section(doc, width, tr("gallery.table"), tr("gallery.table.hint", {{"keys", sym.up_down}}));
  // @bodyshell-example table
  table_->title = tr("gallery.table.title");
  table_->header = {tr("gallery.table.file"), tr("gallery.table.lines"), tr("gallery.table.kind")};
  table_->width = std::min(width, 48);
  doc.add(table_->Render(), kTable);
  // @bodyshell-example-end

  section(doc, width, tr("gallery.field"), tr("gallery.field.hint"));
  // @bodyshell-example text-field
  field_->title = tr("gallery.field.title");
  field_->placeholder = tr("gallery.field.placeholder");
  field_->width = std::min(width, 40);
  doc.add(field_->Render(), kField);
  // @bodyshell-example-end

  section(doc, width, tr("gallery.checkbox"), tr("gallery.checkbox.hint"));
  // @bodyshell-example checkbox
  check_->label = tr("gallery.checkbox.label");
  doc.add(check_->Render(), kCheck);
  // @bodyshell-example-end

  section(doc, width, tr("gallery.tabs"), tr("gallery.tabs.hint", {{"keys", sym.left_right}}));
  // @bodyshell-example tabs
  tabs_->titles.clear();
  for (const i18n::Key tab : kTabs) {
    tabs_->titles.push_back(tr(tab));
  }
  const std::string& open = tabs_->titles[static_cast<std::size_t>(tabs_->selected) % tabs_->titles.size()];
  doc.add(ftxui::vbox({
              tabs_->Render(),
              ftxui::hbox({ftxui::text(" "), styled(tr("gallery.tabs.open", {{"tab", open}}), t.text())}),
          }),
          kTabBar);
  // @bodyshell-example-end

  section(doc, width, tr("gallery.dialog"), tr("gallery.dialog.hint"));
  delete_->label = tr("gallery.dialog.button") + std::string(sym.ellipsis);
  doc.add(ftxui::vbox({
              delete_->Render(),
              !deleted_   ? ftxui::text("")
              : *deleted_ ? styled(tr("gallery.dialog.deleted"), t.danger())
                          : styled(tr("gallery.dialog.kept"), t.success()),
          }),
          kDelete);

  section(doc, width, tr("gallery.progress"), tr("gallery.progress.hint", {{"keys", sym.left_right}}));
  // @bodyshell-example progress-bar
  progress_->width = std::min(width, 40);
  doc.add(progress_->Render(), kProgress);
  // @bodyshell-example-end

  section(doc, width, tr("gallery.spinner"), tr("gallery.spinner.hint"));
  // @bodyshell-example spinner
  spinner_->label = spinner_->turning() ? tr("gallery.spinner.working") + std::string(sym.ellipsis)
                                        : tr("gallery.spinner.stopped");
  doc.add(spinner_->Render(), kSpinner);
  // @bodyshell-example-end

  section(doc, width, tr("gallery.toast"), tr("gallery.toast.hint"));
  notify_->label = tr("gallery.toast.button");
  doc.add(notify_->Render(), kNotify);
  return doc;
}

}  // namespace

std::shared_ptr<Page> components_page(Shell& shell) {
  return std::make_shared<ComponentsPage>(shell);
}

}  // namespace app
