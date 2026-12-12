using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Shell;

namespace Bodyshell.Pages;

/// <summary>
/// The Components page (module <c>gallery</c>): the nine base components, live, each with the keys it takes. Handy
/// while building; remove the module before shipping (<c>--without gallery</c>, or delete this file, its catalogues
/// <c>Locales/gallery.*.json</c>, its tests and its lines in <c>Pages/Page.cs</c>).
/// </summary>
public sealed class ComponentsPage : Page
{
    // The table's rows: a file, its lines and its kind (names that need no translation).
    private static readonly string[][] Files =
    [
        ["Program.cs", "44", "C#"],
        ["Shell/AppShell.cs", "560", "C#"],
        ["Locales/fr.json", "96", "JSON"],
        ["README.md", "240", "Markdown"],
    ];

    public ComponentsPage(AppShell shell)
        : base(shell)
    {
        string upDown = Theme.Symbols.UpDown;
        string leftRight = Theme.Symbols.LeftRight;

        Heading(I18n.T("nav.components"));
        Para(I18n.T("gallery.intro"), gap: 1);

        // 1. A selectable list.
        Section(I18n.T("gallery.list"), I18n.T("gallery.list.hint", ("keys", upDown)));
        string[] folders =
        [
            I18n.T("gallery.list.inbox"),
            I18n.T("gallery.list.drafts"),
            I18n.T("gallery.list.sent"),
            I18n.T("gallery.list.archive"),
            I18n.T("gallery.list.trash"),
        ];
        // @bodyshell-example list
        Paragraph picked = new(I18n.T("gallery.list.none"), Theme.Page, Theme.Page.Muted);
        List = Control(new SelectList(Theme, I18n.T("gallery.list.title"), folders, row =>
        {
            picked.Content = I18n.T("gallery.list.picked", ("folder", folders[row]));
            picked.Paint(Theme.Page.Text);
        }));
        Append(List, height: folders.Length + 2, width: 32);
        Append(picked);
        // @bodyshell-example-end

        // 2. A table.
        Section(I18n.T("gallery.table"), I18n.T("gallery.table.hint", ("keys", upDown)));
        // @bodyshell-example table
        Table = Control(new DataTable(
            Theme,
            I18n.T("gallery.table.title"),
            [I18n.T("gallery.table.file"), I18n.T("gallery.table.lines"), I18n.T("gallery.table.kind")],
            Files));
        Append(Table, height: Files.Length + 4, width: 48);
        // @bodyshell-example-end

        // 3. A text field.
        Section(I18n.T("gallery.field"), I18n.T("gallery.field.hint"));
        // @bodyshell-example text-field
        Field = Control(new TextBox(Theme, I18n.T("gallery.field.title"), Greet));
        Append(Field, height: 3, width: 40);
        // @bodyshell-example-end

        // 4. A checkbox.
        Section(I18n.T("gallery.check"), I18n.T("gallery.check.hint"));
        // @bodyshell-example checkbox
        Check = Control(new Tick(Theme, I18n.T("gallery.check.label")));
        Append(Check);
        // @bodyshell-example-end

        // 5. Tabs.
        Section(I18n.T("gallery.tabs"), I18n.T("gallery.tabs.hint", ("keys", leftRight)));
        // @bodyshell-example tabs
        string[] tabs = [I18n.T("gallery.tabs.general"), I18n.T("gallery.tabs.display"), I18n.T("gallery.tabs.advanced")];
        Tabs = Control(new TabBar(Theme, [.. tabs.Select(tab => (tab, I18n.T("gallery.tabs.open", ("tab", tab))))]));
        Append(Tabs, height: 5, width: 48);
        // @bodyshell-example-end

        // 6. A dialog, with a confirmation.
        Section(I18n.T("gallery.dialog"), I18n.T("gallery.dialog.hint"));
        Paragraph answer = new(string.Empty, Theme.Page, Theme.Page.Text);
        Delete = Control(new AppButton(I18n.T("gallery.dialog.button") + Theme.Symbols.Ellipsis, () =>
            Shell.Confirm(
                I18n.T("gallery.dialog.title"),
                I18n.T("gallery.dialog.text"),
                I18n.T("gallery.dialog.confirm"),
                danger: true,
                deleted =>
                {
                    answer.Content = deleted ? I18n.T("gallery.dialog.deleted") : I18n.T("gallery.dialog.kept");
                    answer.Paint(deleted ? Theme.Page.Danger : Theme.Page.Success);
                    if (deleted)
                    {
                        Shell.Notify(I18n.T("gallery.dialog.done"), ToastKind.Success);
                    }
                })));
        Append(Delete);
        Append(answer);

        // 7. A progress bar.
        Section(I18n.T("gallery.progress"), I18n.T("gallery.progress.hint", ("keys", leftRight)));
        // @bodyshell-example progress-bar
        Progress = Control(new Progress(Theme));
        Append(Progress);
        // @bodyshell-example-end

        // 8. A spinner.
        Section(I18n.T("gallery.spinner"), I18n.T("gallery.spinner.hint"));
        // @bodyshell-example spinner
        Spinner = Control(new Spinner(Theme, turning =>
            turning ? I18n.T("gallery.spinner.working") + Theme.Symbols.Ellipsis : I18n.T("gallery.spinner.stopped")));
        Append(Spinner);
        // @bodyshell-example-end

        // 9. A notification.
        Section(I18n.T("gallery.toast"), I18n.T("gallery.toast.hint"));
        Toast = Control(new AppButton(I18n.T("gallery.toast.button"), () => Shell.Notify(I18n.T("gallery.toast.text"), ToastKind.Success)));
        Append(Toast);
    }

    public SelectList List { get; }

    public DataTable Table { get; }

    public TextBox Field { get; }

    public Tick Check { get; }

    public TabBar Tabs { get; }

    public AppButton Delete { get; }

    public Progress Progress { get; }

    public Spinner Spinner { get; }

    public AppButton Toast { get; }

    // A component's heading and the keys it takes.
    private void Section(string title, string hint)
    {
        Heading(title, gap: 1);
        Para(hint, muted: true);
    }

    // Enter in the text field: a greeting, or a reminder to type a name first.
    private void Greet(string text)
    {
        string name = text.Trim();
        if (name.Length == 0)
        {
            Shell.Notify(I18n.T("gallery.field.empty"), ToastKind.Danger);
            return;
        }

        Shell.Notify(I18n.T("gallery.field.hello", ("name", name)), ToastKind.Success);
        Field.Text = string.Empty;
    }
}
