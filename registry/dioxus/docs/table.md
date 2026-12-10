# Table

Rows under a header that stays in sight while they scroll; a header button sorts its column (as text or as numbers) and again turns the order round; a click or the arrows, Home, End, Page Up and Page Down choose a row, Enter or a double click opens it.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/table.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/table.css`
- `src/components/table.rs`
- `mod table;` in `src/components/mod.rs`
- `pub use table::{Column, Table, next_sort};` in `src/components/mod.rs`
- `include_str!("table.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 358:

```rust
#[component]
fn TableDemo() -> Element {
    let mut sort = use_signal(|| None::<(usize, bool)>);
    let mut selected = use_signal(|| None::<usize>);
    let columns = vec![Column::new(tr("Name")), Column::new(tr("Kind")).fixed(), Column::new(tr("Size (KB)")).numeric(), Column::new(tr("Modified"))];
    let files = [
        ("notes.md", tr("Text"), "12", "2026-11-30"),
        ("budget.xlsx", tr("Spreadsheet"), "96", "2026-11-28"),
        ("holiday.jpg", tr("Picture"), "2 480", "2026-08-14"),
        ("report.pdf", tr("Document"), "1 204", "2026-11-02"),
        ("song.mp3", tr("Audio"), "5 630", "2026-06-21"),
        ("todo.txt", tr("Text"), "3", "2026-12-04"),
        ("logo.png", tr("Picture"), "48", "2026-03-09"),
        ("plan.docx", tr("Document"), "310", "2026-10-17"),
        ("photos.zip", tr("Compressed folder"), "18 950", "2026-09-01"),
        ("data.csv", tr("Spreadsheet"), "742", "2026-11-19"),
        ("readme.md", tr("Text"), "7", "2026-12-01"),
        ("cover.jpg", tr("Picture"), "860", "2026-07-30"),
    ];
    let rows: Vec<Vec<String>> = files.iter().map(|(name, kind, size, date)| vec![name.to_string(), kind.to_string(), size.to_string(), date.to_string()]).collect();
    let names: Vec<&'static str> = files.iter().map(|f| f.0).collect();
    let chosen = selected().and_then(|row| names.get(row).copied()).unwrap_or_default();
    rsx! {
        SettingCard {
            icon: IconName::Grid,
            title: tr("Table"),
            description: tr("A header sorts its column; the arrows choose a row; Enter or a double click opens it"),
            below: rsx! {
                Table {
                    label: tr("Files"),
                    columns,
                    rows,
                    sort: sort(),
                    selected: selected(),
                    height: 220,
                    onsort: move |c| sort.set(next_sort(sort(), c)),
                    onselect: move |row| selected.set(Some(row)),
                    onopen: move |row: usize| notify(ToastKind::Info, tr_with("Opened: {item}", &[("item", &names[row])])),
                }
                if !chosen.is_empty() {
                    p { class: "gallery-output", {tr_with("Chosen: {item}", &[("item", &chosen)])} }
                }
            },
        }
    }
}
```
