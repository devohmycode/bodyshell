using Bodyshell.Components;
using Bodyshell.Pages;
using Bodyshell.Settings;
using Terminal.Gui.Input;

namespace Bodyshell.Tests;

/// <summary>The Components page (module <c>gallery</c>): the nine base components, each shown and used with the keyboard.</summary>
public class GalleryTests
{
    /// <summary>The app on the Components page, tall enough to show it whole, the focus on its control <paramref name="control"/>.</summary>
    private static TestTerminal At(int control, int width = 100, int height = 90, AppSettings? settings = null)
    {
        TestTerminal terminal = new(settings, width: width, height: height);
        terminal.Type((PageList.IndexOf(PageId.Components) + 1).ToString());
        Assert.Equal(PageId.Components, terminal.Shell.Current);
        for (int i = 0; i <= control; i++)
        {
            terminal.Press(Key.Tab);
        }

        Assert.True(terminal.Shell.Page!.Controls[control].HasFocus, $"the focus is on control {control}");
        return terminal;
    }

    private static ComponentsPage Gallery(TestTerminal terminal) => Assert.IsType<ComponentsPage>(terminal.Shell.Page);

    [Fact]
    public void The_gallery_shows_the_nine_components()
    {
        using TestTerminal terminal = At(0);
        string all = terminal.Text();
        string[] shown =
        [
            "┌ Folders ",
            "┌ Files ",
            "┌ Your name ",
            "[ ] Send me a weekly summary",
            "│General│Display│Advanced│",
            "[ Delete the draft… ]",
            "  0%",
            "⠋ Stopped",
            "[ Show a notification ]",
        ];
        foreach (string text in shown)
        {
            Assert.Contains(text, all);
        }

        // nine controls, in the order of the page
        ComponentsPage page = Gallery(terminal);
        Assert.Equal(
            [page.List, page.Table, page.Field, page.Check, page.Tabs, page.Delete, page.Progress, page.Spinner, page.Toast],
            page.Controls);
        Assert.Contains("Enter pick", terminal.Screen()[^1]);
    }

    [Fact]
    public void The_list_moves_and_picks_with_the_keys()
    {
        using TestTerminal terminal = At(0);
        Assert.Contains("Nothing picked yet.", terminal.Text());
        terminal.Press(Key.CursorDown, Key.Enter);
        Assert.Equal(1, Gallery(terminal).List.Row);
        Assert.Contains("Picked: Drafts", terminal.Text());
        // ↑ ↓ stay in the list
        Assert.True(Gallery(terminal).List.HasFocus);
    }

    [Fact]
    public void The_table_moves_between_its_rows()
    {
        using TestTerminal terminal = At(1);
        terminal.Press(Key.CursorDown, Key.CursorDown);
        Assert.Equal(2, Gallery(terminal).Table.Row);
        Assert.True(Gallery(terminal).Table.HasFocus, "↑ ↓ stay in the table");
        Assert.Equal(" ↑↓ move  Tab focus  Esc back  Ctrl+B pane  ? help  q quit", terminal.Screen()[^1].TrimEnd());
    }

    [Fact]
    public void The_text_field_takes_every_letter_and_enter_sends_it()
    {
        using TestTerminal terminal = At(2);
        terminal.Type("Adaq?1");
        // q and ? are typed into the field, and the digit opens no page
        Assert.False(terminal.Shell.Quitting);
        Assert.False(terminal.Shell.DialogOpen);
        Assert.Equal(PageId.Components, terminal.Shell.Current);
        Assert.Equal("Adaq?1", Gallery(terminal).Field.Text);
        Assert.Equal(" Enter send  Tab focus  Esc back  Ctrl+C quit", terminal.Screen()[^1].TrimEnd());

        terminal.Press(Key.Enter);
        Assert.Contains("Hello, Adaq?1!", terminal.Text());
        Assert.Equal(string.Empty, Gallery(terminal).Field.Text);

        // an empty field says so
        terminal.Press(Key.Enter);
        Assert.Equal(ToastKind.Danger, terminal.Shell.Toast?.Kind);
        Assert.Contains("Type a name first.", terminal.Text());

        // Ctrl+C quits, even from the field
        terminal.Press(Key.C.WithCtrl);
        Assert.True(terminal.Shell.Quitting);
    }

    [Fact]
    public void Space_ticks_the_checkbox()
    {
        using TestTerminal terminal = At(3);
        terminal.Press(Key.Space);
        Assert.True(Gallery(terminal).Check.Ticked);
        Assert.Contains("[✓] Send me a weekly summary", terminal.Text());
        Assert.Contains("Space tick", terminal.Screen()[^1]);
    }

    [Fact]
    public void The_arrows_open_another_tab()
    {
        using TestTerminal terminal = At(4);
        Assert.Contains("The General tab is open.", terminal.Text());
        terminal.Press(Key.CursorRight);
        Assert.Equal(1, Gallery(terminal).Tabs.Selected);
        Assert.Contains("The Display tab is open.", terminal.Text());
        Assert.StartsWith(" ←→ switch  ↑↓ move", terminal.Screen()[^1]);

        // ↑ ↓ go to the control before or after
        terminal.Press(Key.CursorDown);
        Assert.True(Gallery(terminal).Delete.HasFocus);
        terminal.Press(Key.CursorUp);
        Assert.True(Gallery(terminal).Tabs.HasFocus);
    }

    [Fact]
    public void The_dialog_asks_before_deleting()
    {
        using TestTerminal terminal = At(5);
        terminal.Press(Key.Enter);
        Assert.Contains("Delete the draft?", terminal.Text());

        // the dialog starts on Cancel
        terminal.Press(Key.Enter);
        Assert.Contains("The draft was kept.", terminal.Text());
        Assert.True(Gallery(terminal).Delete.HasFocus, "the focus is back on the button");

        terminal.Press(Key.Enter, Key.CursorLeft, Key.Enter);
        string all = terminal.Text();
        Assert.Contains("The draft was deleted.", all);
        Assert.Contains("Draft deleted", all);
    }

    [Fact]
    public void The_progress_bar_changes_and_fills_by_itself()
    {
        using TestTerminal terminal = At(6);
        terminal.Press(Key.CursorRight, Key.CursorRight, Key.CursorRight);
        Assert.Contains(" 30%", terminal.Text());
        terminal.Press(Key.Enter);
        terminal.Advance(TimeSpan.FromSeconds(5));
        Assert.Contains("100%", terminal.Text());
        Assert.False(Gallery(terminal).Progress.Running);
    }

    [Fact]
    public void The_spinner_turns_while_it_works()
    {
        using TestTerminal terminal = At(7);
        terminal.Press(Key.Enter);
        Assert.True(Gallery(terminal).Spinner.Turning);
        terminal.Advance(TimeSpan.FromMilliseconds(250));
        Assert.Contains("⠹ Working…", terminal.Text());
        terminal.Press(Key.Enter);
        Assert.Contains("⠋ Stopped", terminal.Text());
    }

    [Fact]
    public void The_notification_goes_away_by_itself()
    {
        using TestTerminal terminal = At(8, width: 80, height: 24);
        terminal.Press(Key.Enter);
        Assert.Contains("This notification goes away by itself.", terminal.Text());
        terminal.Advance(Toast.Life);
        Assert.DoesNotContain("This notification", terminal.Text());
        Assert.Null(terminal.Shell.Toast);
    }

    [Fact]
    public void The_page_scrolls_to_the_focused_component_at_80_by_24()
    {
        using TestTerminal terminal = At(8, width: 80, height: 24);
        Assert.Contains("[ Show a notification ]", terminal.Text());
        Assert.True(terminal.Shell.Scroll > 0);
    }

    [Fact]
    public void The_gallery_speaks_french_too()
    {
        using TestTerminal terminal = At(0, settings: new AppSettings { Language = LanguageChoice.French });
        string all = terminal.Text();
        Assert.Contains("Composants", all);
        Assert.Contains("┌ Dossiers ", all);
        Assert.Contains("[ Supprimer le brouillon… ]", all);
        Assert.Contains("Rien de pris pour l'instant.", all);
    }
}
