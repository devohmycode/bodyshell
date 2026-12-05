using Bodyshell.Components;
using Bodyshell.Platform;
using Bodyshell.Theming;
using Terminal.Gui.Drawing;
using Terminal.Gui.Input;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Tests;

/// <summary>The base components, each drawn alone on a simulated terminal and used with the keyboard.</summary>
public class ComponentTests
{
    private static readonly string[] Folders = ["Inbox", "Drafts", "Sent"];

    [Fact]
    public void A_selectable_list_moves_and_picks_with_the_keys()
    {
        int picked = -1;
        using ComponentHost<SelectList> host = new(theme => new SelectList(theme, "Folders", Folders, row => picked = row) { Width = 20 });
        string[] screen = host.Screen();
        Assert.Equal("┌ Folders ─────────┐", screen[0][..20]);
        Assert.Equal("│ Inbox            │", screen[1][..20]);
        Assert.Equal("│ Sent             │", screen[3][..20]);
        Assert.Equal("└──────────────────┘", screen[4][..20]);
        // the row under the pointer of the focused list: background on accent; the box takes the accent too
        Assert.Equal(host.Theme.Page.Selected(true), host.AttributeAt(2, 1));
        Assert.Equal(host.Theme.Page.Text, host.AttributeAt(2, 2));
        Assert.Equal(host.Theme.Page.Border(true), host.AttributeAt(0, 0));

        host.Press(Key.CursorDown);
        Assert.Equal(1, host.View.Row);
        host.Type("j");
        Assert.Equal(2, host.View.Row);
        // ↓ stops on the last row
        host.Press(Key.CursorDown);
        Assert.Equal(2, host.View.Row);
        host.Type("k");
        Assert.Equal(1, host.View.Row);
        host.Press(Key.Home);
        Assert.Equal(0, host.View.Row);
        host.Press(Key.End);
        Assert.Equal(2, host.View.Row);
        Assert.Equal(host.Theme.Page.Selected(true), host.AttributeAt(2, 3));

        host.Press(Key.Enter);
        Assert.Equal(2, picked);
        host.Press(Key.Home, Key.Space);
        Assert.Equal(0, picked);

        // a click picks the row under it
        host.Click(4, 2);
        Assert.Equal(1, host.View.Row);
    }

    [Fact]
    public void A_table_shows_its_header_and_moves_between_its_rows()
    {
        string[][] rows = [["Program.cs", "44", "C#"], ["README.md", "240", "Markdown"], ["fr.json", "96", "JSON"]];
        using ComponentHost<DataTable> host = new(theme => new DataTable(theme, "Files", ["File", "Lines", "Kind"], rows) { Width = 36 }, height: 10);
        string[] screen = host.Screen();
        Assert.Equal("┌ Files ───────────────────────────┐", screen[0][..36]);
        Assert.Matches(@"^│ File +Lines +Kind +│", screen[1]);
        Assert.Matches(@"^│ ─+ │", screen[2]);
        Assert.Matches(@"^│ Program\.cs +44 +C# +│", screen[3]);
        Assert.Matches(@"^│ fr\.json +96 +JSON +│", screen[5]);
        Assert.Equal("└──────────────────────────────────┘", screen[6][..36]);
        Assert.Equal(0, host.View.Row);
        // the whole row under the pointer stands out
        Assert.Equal(host.Theme.Page.Selected(true), host.AttributeAt(2, 3));
        Assert.Equal(host.Theme.Page.Selected(true), host.AttributeAt(30, 3));

        host.Press(Key.CursorDown);
        host.Type("j");
        Assert.Equal(2, host.View.Row);
        host.Press(Key.CursorDown);
        Assert.Equal(2, host.View.Row);
        host.Type("k");
        Assert.Equal(1, host.View.Row);
        Assert.Equal(host.Theme.Page.Selected(true), host.AttributeAt(2, 4));
    }

    [Fact]
    public void A_text_field_takes_every_letter_and_enter_sends_it()
    {
        string? sent = null;
        using ComponentHost<TextBox> host = new(theme => new TextBox(theme, "Your name", text => sent = text) { Width = 24 });
        string[] screen = host.Screen();
        Assert.Equal("┌ Your name ───────────┐", screen[0][..24]);
        Assert.Equal("│                      │", screen[1][..24]);
        Assert.Equal("└──────────────────────┘", screen[2][..24]);

        // q, ? and the digits are text here
        host.Type("Ada q?1");
        Assert.Equal("Ada q?1", host.View.Text);
        Assert.Equal("│ Ada q?1              │", host.Screen()[1][..24]);
        host.Press(Key.Backspace);
        Assert.Equal("Ada q?", host.View.Text);
        Assert.Null(sent);
        host.Press(Key.Enter);
        Assert.Equal("Ada q?", sent);
    }

    [Fact]
    public void A_checkbox_is_ticked_with_space_or_enter()
    {
        using (ComponentHost<Tick> host = new(theme => new Tick(theme, "Send me a weekly summary")))
        {
            Assert.StartsWith("[ ] Send me a weekly summary", host.Screen()[0]);
            host.Press(Key.Space);
            Assert.True(host.View.Ticked);
            Assert.StartsWith("[✓] Send me a weekly summary", host.Screen()[0]);
            host.Press(Key.Enter);
            Assert.False(host.View.Ticked);
            // a click ticks it too
            host.Click(1, 0);
            Assert.True(host.View.Ticked);
        }

        using ComponentHost<Tick> ascii = new(theme => new Tick(theme, "Send me a weekly summary", ticked: true), ascii: true);
        Assert.StartsWith("[x] Send me a weekly summary", ascii.Screen()[0]);
    }

    [Fact]
    public void Tabs_open_with_the_arrows()
    {
        (string, string)[] tabs = [("General", "The General tab is open."), ("Display", "The Display tab is open.")];
        int opened = -1;
        using ComponentHost<TabBar> host = new(theme => new TabBar(theme, tabs, tab => opened = tab) { Width = 34 });
        string all = host.Text();
        Assert.Contains("│General│Display│", all);
        Assert.Contains("│ The General tab is open.", all);
        Assert.Equal(0, host.View.Selected);

        host.Press(Key.CursorRight);
        Assert.Equal(1, host.View.Selected);
        Assert.Equal(1, opened);
        Assert.Contains("│ The Display tab is open.", host.Text());
        host.Press(Key.CursorLeft);
        Assert.Equal(0, host.View.Selected);
        host.Type("l");
        Assert.Equal(1, host.View.Selected);
        host.Type("h");
        Assert.Equal(0, host.View.Selected);
    }

    [Fact]
    public void A_dialog_asks_and_the_keys_answer()
    {
        using ComponentHost<View> host = new(_ => new View(), width: 60, height: 12);
        bool? answer = null;

        ConfirmDialog Ask(bool danger)
        {
            answer = null;
            ConfirmDialog dialog = new(host.Theme, "Delete the draft?", "The draft will be gone for good.", "Delete", "Cancel", danger, confirmed => answer = confirmed, 60);
            dialog.Open(host.App);
            return dialog;
        }

        // a dialog that deletes starts on "Cancel"
        using ConfirmDialog first = Ask(danger: true);
        string all = host.Text();
        Assert.Contains("┌ Delete the draft? ─", all);
        Assert.Contains("│ The draft will be gone for good.", all);
        Assert.Contains("[ Delete ]  [ Cancel ]", all);
        Assert.True(first.IsOpen);
        host.Press(Key.Enter);
        Assert.False(answer);
        Assert.False(first.IsOpen);
        Assert.DoesNotContain("Delete the draft?", host.Text());

        // ← → and Tab choose the button, Enter presses it
        using ConfirmDialog second = Ask(danger: true);
        host.Press(Key.CursorLeft, Key.Enter);
        Assert.True(answer);
        using ConfirmDialog third = Ask(danger: true);
        host.Press(Key.Tab, Key.Tab, Key.CursorRight, Key.Space);
        Assert.True(answer);

        // Esc cancels
        using ConfirmDialog fourth = Ask(danger: true);
        host.Press(Key.CursorLeft, Key.Esc);
        Assert.False(answer);

        // a dialog that loses nothing starts on its confirmation
        using ConfirmDialog fifth = Ask(danger: false);
        host.Press(Key.Enter);
        Assert.True(answer);
    }

    [Fact]
    public void A_progress_bar_changes_with_the_arrows_and_fills_over_time()
    {
        using (ComponentHost<Progress> host = new(theme => new Progress(theme), width: 26))
        {
            // twenty cells of bar, then the percentage
            Assert.Equal("                       0%", host.Screen()[0][..25]);
            host.Press(Key.CursorRight, Key.CursorRight);
            Assert.Equal(20, host.View.Percent);
            Assert.Equal("████                  20%", host.Screen()[0][..25]);
            host.Press(Key.CursorLeft);
            Assert.Equal(10, host.View.Percent);
            host.Type("l");
            Assert.Equal(20, host.View.Percent);

            // Enter fills it by two percent every tenth of a second, until it is full
            host.Press(Key.Enter);
            Assert.True(host.View.Running);
            host.Advance(TimeSpan.FromMilliseconds(250));
            Assert.Equal(24, host.View.Percent);
            host.Press(Key.Enter);
            Assert.False(host.View.Running);
            host.Advance(TimeSpan.FromSeconds(1));
            Assert.Equal(24, host.View.Percent);
            host.Press(Key.Space);
            host.Advance(TimeSpan.FromSeconds(10));
            Assert.Equal(100, host.View.Percent);
            Assert.False(host.View.Running, "a full bar stops");
            Assert.Equal("████████████████████ 100%", host.Screen()[0][..25]);
            // the part still empty stands on the theme's surface
            host.View.Set(50);
            Assert.Equal(Palette.Dark.Surface, host.AttributeAt(15, 0).Background);
            Assert.Equal(Palette.Dark.Accent, host.AttributeAt(5, 0).Foreground);
        }

        using ComponentHost<Progress> ascii = new(theme => new Progress(theme, 50), width: 26, ascii: true, depth: ColorDepth.NoColor);
        Assert.Equal("##########            50%", ascii.Screen()[0][..25]);
        // without colours the empty part is underlined, so that it shows
        Assert.True(ascii.AttributeAt(15, 0).Style.HasFlag(TextStyle.Underline));
    }

    [Fact]
    public void A_spinner_turns_one_frame_every_tenth_of_a_second()
    {
        static string Label(bool turning) => turning ? "Working…" : "Stopped";

        using (ComponentHost<Spinner> host = new(theme => new Spinner(theme, Label)))
        {
            Assert.StartsWith("⠋ Stopped", host.Screen()[0]);
            host.Press(Key.Enter);
            Assert.True(host.View.Turning);
            Assert.StartsWith("⠋ Working…", host.Screen()[0]);
            host.Advance(TimeSpan.FromMilliseconds(250));
            Assert.StartsWith("⠹ Working…", host.Screen()[0]);
            host.Advance(TimeSpan.FromMilliseconds(800));
            // ten frames, then round again
            Assert.StartsWith("⠋ Working…", host.Screen()[0]);

            host.Press(Key.Space);
            Assert.False(host.View.Turning);
            host.Advance(TimeSpan.FromSeconds(1));
            Assert.StartsWith("⠋ Stopped", host.Screen()[0]);
        }

        using ComponentHost<Spinner> ascii = new(theme => new Spinner(theme, Label), ascii: true);
        ascii.Press(Key.Enter);
        ascii.Advance(TimeSpan.FromMilliseconds(100));
        Assert.StartsWith("/ Working", ascii.Screen()[0]);
    }

    [Fact]
    public void A_notification_is_a_box_as_wide_as_its_text()
    {
        using (ComponentHost<Toast> host = new(theme => new Toast(theme, "Saved", ToastKind.Success, 40)))
        {
            string[] screen = host.Screen();
            Assert.Equal("┌───────┐", screen[0].TrimEnd());
            Assert.Equal("│ Saved │", screen[1].TrimEnd());
            Assert.Equal("└───────┘", screen[2].TrimEnd());
            // on the theme's surface, its border in the success colour
            Assert.Equal(Palette.Dark.Success, host.AttributeAt(0, 0).Foreground);
            Assert.Equal(Palette.Dark.Surface, host.AttributeAt(2, 1).Background);
            Assert.Equal(Toast.Life, TimeSpan.FromSeconds(3));
        }

        // a long text wraps: the box is never wider than 48 columns, nor than the room it has
        using ComponentHost<Toast> narrow = new(theme => new Toast(theme, "The settings could not be saved: the folder is read-only", ToastKind.Danger, 30));
        Assert.True(narrow.View.Columns <= 28);
        Assert.True(narrow.View.Rows > 3);
        Assert.Equal(Palette.Dark.Danger, narrow.AttributeAt(0, 0).Foreground);
    }

    [Fact]
    public void Radio_buttons_change_with_the_arrows()
    {
        int chosen = -1;
        using (ComponentHost<Choice> host = new(theme => new Choice(theme, ["System", "Dark", "Light"], 1, option => chosen = option)))
        {
            Assert.Equal("( ) System   (•) Dark   ( ) Light", host.Screen()[0].TrimEnd());
            host.Press(Key.CursorRight);
            Assert.Equal(2, chosen);
            Assert.Equal("( ) System   ( ) Dark   (•) Light", host.Screen()[0].TrimEnd());
            // → stops on the last option; Enter and Space go to the next one, round
            host.Press(Key.CursorRight);
            Assert.Equal(2, host.View.Selected);
            host.Press(Key.Enter);
            Assert.Equal(0, host.View.Selected);
            host.Press(Key.CursorLeft);
            Assert.Equal(0, host.View.Selected);
            host.Press(Key.Space);
            Assert.Equal(1, chosen);
            // a click chooses the option under it
            host.Click(26, 0);
            Assert.Equal(2, chosen);
        }

        using ComponentHost<Choice> ascii = new(theme => new Choice(theme, ["Unicode", "ASCII"], 1, _ => { }, gap: 2), ascii: true);
        Assert.Equal("( ) Unicode  (*) ASCII", ascii.Screen()[0].TrimEnd());
    }

    [Fact]
    public void A_dropdown_list_changes_with_the_arrows_and_opens_with_enter()
    {
        int chosen = -1;
        using ComponentHost<Select> host = new(theme => new Select(theme, ["System (English)", "English", "Français"], 1, option => chosen = option), height: 6);
        Assert.Equal("[ English              ▾ ]", host.Screen()[0].TrimEnd());

        host.Press(Key.CursorRight);
        Assert.Equal(2, chosen);
        Assert.Equal("[ Français             ▾ ]", host.Screen()[0].TrimEnd());
        host.Press(Key.CursorLeft, Key.CursorLeft, Key.CursorLeft);
        Assert.Equal(0, chosen);

        // Enter opens the list under the box, the pointer on the value chosen
        host.Press(Key.Enter);
        Assert.True(host.View.Open);
        host.View.Fit(40);
        string[] open = host.Screen();
        Assert.Equal("  ▸ System (English)", open[1].TrimEnd());
        Assert.Equal("    English", open[2].TrimEnd());
        Assert.Equal("    Français", open[3].TrimEnd());
        host.Press(Key.CursorDown, Key.CursorDown, Key.CursorDown, Key.Enter);
        Assert.Equal(2, chosen);
        Assert.False(host.View.Open);

        // Esc closes the list and chooses nothing
        host.Press(Key.Space, Key.CursorUp, Key.Esc);
        Assert.False(host.View.Open);
        Assert.Equal(2, host.View.Selected);
    }

    [Fact]
    public void A_button_is_pressed_with_enter_space_or_a_click()
    {
        int presses = 0;
        using ComponentHost<AppButton> host = new(theme => new AppButton("Restore the defaults", () => presses++));
        Assert.Equal("[ Restore the defaults ]", host.Screen()[0].TrimEnd());
        Assert.Equal(host.Theme.Page.Selected(true), host.AttributeAt(2, 0));
        host.Press(Key.Enter);
        host.Press(Key.Space);
        Assert.Equal(2, presses);
        host.Click(3, 0);
        Assert.Equal(3, presses);
    }

    [Fact]
    public void A_paragraph_wraps_to_its_width_and_keeps_its_underscores()
    {
        using ComponentHost<Paragraph> host = new(theme => new Paragraph("NO_COLOR turns colours off, whatever its value.", theme.Page, theme.Page.Muted, prefix: "  1. "), width: 30);
        string[] screen = host.Screen();
        Assert.Equal("  1. NO_COLOR turns colours", screen[0].TrimEnd());
        Assert.Equal("     off, whatever its value.", screen[1].TrimEnd());
        Assert.Equal(host.Theme.Page.Muted, host.AttributeAt(6, 0));
        Assert.Equal(["a narrow", "column of", "text"], TextTools.Wrap("a narrow column of text", 9));
        Assert.Equal("Settings f…", TextTools.Truncate("Settings file", 11, "…"));
    }
}
