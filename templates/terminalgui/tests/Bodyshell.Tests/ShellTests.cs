using Bodyshell.Pages;
using Bodyshell.Platform;
using Bodyshell.Settings;
using Bodyshell.Shell;
using Terminal.Gui.Drawing;
using Terminal.Gui.Input;

namespace Bodyshell.Tests;

/// <summary>The shell: its drawing at 80 × 24 and 120 × 40, its keys, the mouse, the terminal's size, colours and symbols.</summary>
public class ShellTests
{
    private static readonly string Head = $" {AppInfo.Mark} {AppInfo.AppName}  ›  ";

    /// <summary>The first <paramref name="count"/> characters of a row.</summary>
    private static string Start(string row, int count) => row[..Math.Min(count, row.Length)];

    [Fact]
    public void The_shell_fits_in_80_by_24()
    {
        using TestTerminal terminal = new();
        string[] screen = terminal.Screen();
        string all = terminal.Text();

        Assert.Equal(24, screen.Length);
        Assert.All(screen, row => Assert.Equal(80, row.Length));
        Assert.StartsWith(Head + "Home", screen[0]);
        Assert.EndsWith("dark · English ", screen[0]);
        // the pane is 20 columns wide, the content takes the rest
        Assert.Equal("┌─ Pages ──────────┐┌", Start(screen[1], 21));
        Assert.EndsWith("┐", screen[1]);
        Assert.StartsWith("└", screen[22]);
        Assert.EndsWith("┘", screen[22]);
        Assert.Equal("│ ▸ Home           │", Start(screen[3], 20));
        for (int i = 0; i < PageList.All.Count; i++)
        {
            Assert.Contains(PageList.Title(PageList.All[i]), Start(screen[3 + i], 20));
        }

        Assert.Contains($"│ Welcome to {AppInfo.AppName}", screen[3]);
        Assert.Equal(" ↑↓ move  Enter open  Tab focus  Ctrl+B pane  ? help  q quit", screen[23].TrimEnd());
        // the whole Home page is in view: the cards and the first steps, with no scroll bar
        foreach (string text in new[] { "┌ App shell ", "┌ Adjustable theme ", "Getting started", "3. Run dotnet test" })
        {
            Assert.Contains(text, all);
        }

        Assert.DoesNotContain("▲", all);
    }

    [Fact]
    public void The_appearance_page_at_120_by_40_follows_the_drawing()
    {
        AppSettings settings = new() { Theme = ThemeChoice.Dark, Language = LanguageChoice.English };
        using TestTerminal terminal = new(settings, width: 120, height: 40);
        terminal.Shell.Open(PageId.Appearance);
        terminal.Press(Key.Tab);
        string[] screen = terminal.Screen();
        int appearance = 3 + PageList.IndexOf(PageId.Appearance);

        Assert.StartsWith(Head + "Appearance", screen[0]);
        Assert.EndsWith("dark · English · truecolor ", screen[0]);
        // the pane is 26 columns wide
        Assert.Equal("┌─ Pages ────────────────┐┌", Start(screen[1], 27));
        Assert.Contains("│ ▸ Appearance", screen[appearance]);
        Assert.Contains("│ Appearance", screen[3]);
        Assert.Contains("│ Theme                        ( ) System   (•) Dark   ( ) Light", screen[5]);
        Assert.Contains("Light or dark colours; System follows the terminal's own background.", screen[6]);
        Assert.Contains("│ Language                     [ English              ▾ ]", screen[8]);
        Assert.Contains("System follows the language of the device (LANG). Texts change at once.", screen[9]);
        Assert.Contains("│ Symbols                      (•) Unicode   ( ) ASCII", screen[11]);
        Assert.Contains("│ Colours                      truecolor (from COLORTERM)", screen[14]);
        Assert.Contains("NO_COLOR turns colours off", screen[15]);
        Assert.Contains("───────", screen[17]);
        Assert.Contains("│ Settings file", screen[18]);
        Assert.Contains($"{AppInfo.ConfigDirVariable} points the app at another folder.", screen[19]);
        Assert.Contains("│ [ Restore the defaults ]", screen[21]);
        Assert.Equal(" ↑↓ move  ←→ change  Enter choose  Tab focus  Esc back  Ctrl+B pane  ? help  q quit", screen[39].TrimEnd());
    }

    [Fact]
    public void A_terminal_too_small_shows_only_a_message_until_there_is_room()
    {
        using TestTerminal terminal = new(width: 59, height: 20);
        string small = terminal.Text();
        Assert.Contains("The terminal is too small (60 × 20 at least)", small);
        Assert.DoesNotContain("Pages", small);

        terminal.Resize(60, 19);
        Assert.Contains("too small", terminal.Text());

        // back as soon as there is room
        terminal.Resize(60, 20);
        string[] fits = terminal.Screen();
        Assert.Contains(AppInfo.AppName, fits[0]);
        Assert.Contains("q quit", fits[19]);
        Assert.DoesNotContain("too small", terminal.Text());
    }

    [Fact]
    public void The_focus_is_where_it_was_when_the_terminal_has_room_again()
    {
        // a real terminal may give its size after the first drawing: the app then starts as if it were too small
        using TestTerminal terminal = new(width: 20, height: 5);
        terminal.Screen();
        terminal.Resize(80, 24);
        string[] screen = terminal.Screen();
        Assert.True(terminal.Shell.PaneFocused, "the focus starts in the pane");
        Assert.Equal(" ↑↓ move  Enter open  Tab focus  Ctrl+B pane  ? help  q quit", screen[23].TrimEnd());
        terminal.Press(Key.CursorDown, Key.Enter);
        Assert.Equal(PageList.All[1], terminal.Shell.Current);

        // a control keeps the focus through a moment without room
        terminal.Shell.Open(PageId.Appearance);
        terminal.Press(Key.Tab, Key.Tab);
        Assert.True(terminal.Shell.Page!.Controls[1].HasFocus);
        terminal.Resize(30, 10);
        terminal.Screen();
        terminal.Resize(80, 24);
        terminal.Screen();
        Assert.False(terminal.Shell.PaneFocused);
        Assert.True(terminal.Shell.Page.Controls[1].HasFocus);
    }

    [Fact]
    public void The_pane_folds_below_70_columns_and_with_ctrl_b()
    {
        using TestTerminal terminal = new(width: 69);
        Assert.DoesNotContain("Pages", terminal.Screen()[1]);

        // back when the terminal widens again
        terminal.Resize(70, 24);
        Assert.Contains("Pages", terminal.Screen()[1]);

        terminal.Resize(80, 24);
        terminal.Press(Key.B.WithCtrl);
        Assert.DoesNotContain("Pages", terminal.Screen()[1]);
        Assert.False(terminal.Shell.Settings.Pane, "the fold is a setting");

        // a pane the user folded stays folded
        terminal.Resize(120, 24);
        Assert.DoesNotContain("Pages", terminal.Screen()[1]);
        terminal.Press(Key.B.WithCtrl);
        Assert.Contains("Pages", terminal.Screen()[1]);

        // below 70 columns, Ctrl+B shows the pane for now
        terminal.Resize(65, 24);
        Assert.DoesNotContain("Pages", terminal.Screen()[1]);
        terminal.Press(Key.B.WithCtrl);
        Assert.Contains("Pages", terminal.Screen()[1]);
        Assert.True(terminal.Shell.Settings.Pane);
    }

    [Fact]
    public void The_keys_open_pages_and_move_the_focus()
    {
        using TestTerminal terminal = new();
        AppShell shell = terminal.Shell;
        int last = PageList.All.Count - 1;
        terminal.Screen();

        // ↓ goes down the pane and stops on its last page; Enter opens the page under the pointer
        for (int i = 0; i < 9; i++)
        {
            terminal.Press(Key.CursorDown);
        }

        terminal.Press(Key.Enter);
        Assert.Equal(PageList.All[last], shell.Current);
        // k goes up, Space opens too
        terminal.Type("k");
        terminal.Press(Key.Space);
        Assert.Equal(PageList.All[last - 1], shell.Current);
        // a digit opens the page with this number
        terminal.Type((PageList.IndexOf(PageId.Appearance) + 1).ToString());
        Assert.Equal(PageId.Appearance, shell.Current);
        Assert.True(shell.PaneFocused);

        // Tab goes through the page's controls and back to the pane
        int controls = shell.Page!.Controls.Count;
        terminal.Press(Key.Tab);
        Assert.False(shell.PaneFocused);
        Assert.True(shell.Page.Controls[0].HasFocus);
        terminal.Press(Key.CursorDown);
        terminal.Type("j");
        Assert.True(shell.Page.Controls[2].HasFocus);
        for (int i = 2; i < controls; i++)
        {
            terminal.Press(Key.Tab);
        }

        Assert.True(shell.PaneFocused);
        terminal.Press(Key.Tab.WithShift);
        Assert.True(shell.Page.Controls[controls - 1].HasFocus);
        // ↓ stops on the last control; Esc goes back to the pane
        terminal.Press(Key.CursorDown);
        Assert.True(shell.Page.Controls[controls - 1].HasFocus);
        terminal.Press(Key.Esc);
        Assert.True(shell.PaneFocused);
        Assert.False(shell.Quitting);
    }

    [Fact]
    public void Q_and_ctrl_c_quit()
    {
        using TestTerminal first = new();
        first.Type("q");
        Assert.True(first.Shell.Quitting);
        Assert.True(first.Shell.StopRequested);

        using TestTerminal second = new();
        second.Press(Key.C.WithCtrl);
        Assert.True(second.Shell.Quitting);
    }

    [Fact]
    public void The_help_opens_with_a_question_mark_and_esc_closes_it()
    {
        using TestTerminal terminal = new();
        terminal.Type("?");
        string help = terminal.Text();
        Assert.Contains("┌ Keys ", help);
        Assert.Contains("Fold or unfold the navigation pane", help);
        Assert.Contains("Esc closes this help.", help);
        Assert.Equal(" Esc close", terminal.Screen()[23].TrimEnd());

        // nothing behind the help moves while it is open
        terminal.Press(Key.CursorDown, Key.Tab);
        terminal.Type("3");
        Assert.Equal(PageId.Home, terminal.Shell.Current);
        Assert.True(terminal.Shell.DialogOpen);

        // ?, Enter and Esc close it
        terminal.Type("?");
        Assert.False(terminal.Shell.DialogOpen);
        terminal.Type("?");
        terminal.Press(Key.Enter);
        Assert.False(terminal.Shell.DialogOpen);
        terminal.Type("?");
        terminal.Press(Key.Esc);
        Assert.False(terminal.Shell.DialogOpen);
        Assert.DoesNotContain("┌ Keys ", terminal.Text());
        Assert.True(terminal.Shell.PaneFocused);
        Assert.Equal(PageId.Home, terminal.Shell.Current);

        // it fits the smallest terminal
        terminal.Resize(60, 20);
        terminal.Screen();
        terminal.Type("?");
        Assert.Contains("Esc closes this help.", terminal.Text());
    }

    [Fact]
    public void The_mouse_opens_pages_presses_controls_and_scrolls()
    {
        using TestTerminal terminal = new();
        AppShell shell = terminal.Shell;
        terminal.Click(4, 3 + PageList.IndexOf(PageId.About));
        Assert.Equal(PageId.About, shell.Current);

        // a click on an option of the theme chooses it and gives the control the focus
        terminal.Resize(120, 40);
        shell.Open(PageId.Appearance);
        string row = terminal.Screen()[5];
        terminal.Click(row.IndexOf("( ) Light", StringComparison.Ordinal) + 2, 5);
        Assert.Equal(ThemeChoice.Light, shell.Settings.Theme);
        Assert.False(shell.PaneFocused);
        Assert.True(shell.Page!.Controls[0].HasFocus);

        // the wheel scrolls a page longer than the area
        terminal.Resize(80, 20);
        Assert.Equal(0, shell.Scroll);
        terminal.Wheel(40, 10, down: true);
        Assert.Equal(3, shell.Scroll);
        terminal.Wheel(40, 10, down: false);
        Assert.Equal(0, shell.Scroll);
    }

    [Fact]
    public void A_page_longer_than_the_area_scrolls_to_the_focused_control()
    {
        using TestTerminal terminal = new(width: 70, height: 20);
        terminal.Shell.Open(PageId.Appearance);
        terminal.Screen();
        terminal.Press(Key.Tab.WithShift);
        string all = terminal.Text();
        Assert.Contains("[ Restore the defaults ]", all);
        Assert.True(terminal.Shell.Scroll > 0, "the page scrolled down to the button");
        // a scroll bar says there is more
        Assert.Contains("▲", all);
        Assert.Contains("▼", all);

        // Page Up and Page Down scroll it too
        terminal.Press(Key.PageUp);
        Assert.Equal(0, terminal.Shell.Scroll);
        terminal.Press(Key.PageDown);
        Assert.True(terminal.Shell.Scroll > 0);
    }

    [Fact]
    public void A_page_without_controls_scrolls_with_the_arrows()
    {
        using TestTerminal terminal = new(width: 60, height: 20);
        terminal.Screen();
        Assert.Equal(" ↑↓ scroll  Tab focus  Ctrl+B pane  ? help  q quit", terminal.Screen()[19].TrimEnd());
        terminal.Press(Key.CursorDown, Key.CursorDown);
        Assert.Equal(2, terminal.Shell.Scroll);
        terminal.Press(Key.End);
        int end = terminal.Shell.Scroll;
        Assert.True(end >= 2);
        terminal.Press(Key.CursorDown);
        Assert.Equal(end, terminal.Shell.Scroll);
        terminal.Press(Key.Home);
        Assert.Equal(0, terminal.Shell.Scroll);
    }

    [Fact]
    public void The_language_changes_at_once()
    {
        using TestTerminal terminal = new(new AppSettings { Language = LanguageChoice.English });
        terminal.Shell.Open(PageId.Appearance);
        terminal.Press(Key.Tab, Key.CursorDown, Key.CursorRight);
        Assert.Equal(LanguageChoice.French, terminal.Shell.Settings.Language);
        string[] screen = terminal.Screen();
        Assert.Contains("Apparence", screen[0]);
        Assert.EndsWith("sombre · Français · truecolor ", screen[0]);
        Assert.Contains("Thème", terminal.Text());
        Assert.Contains("déplacer", screen[23]);
        // the focus stays on the language
        Assert.True(terminal.Shell.Page!.Controls[1].HasFocus);
    }

    [Fact]
    public void System_follows_the_language_of_the_system()
    {
        using TestTerminal french = new(env: TerminalEnv.Plain with { Language = Localization.Language.French });
        Assert.Contains("Accueil", french.Screen()[0]);
        Assert.Contains("sombre · Français", french.Screen()[0]);
    }

    [Fact]
    public void Colours_follow_the_depth_and_no_color_turns_them_off()
    {
        // truecolor: the palette's own colours, the dark theme's then the light one's
        using (TestTerminal dark = new())
        {
            Assert.Equal(new Color(0x1c, 0x1f, 0x25), dark.AttributeAt(40, 20).Background);
            Assert.Equal(new Color(0xd5, 0xd7, 0xdb), dark.AttributeAt(22, 5).Foreground);
            // the row under the pointer of the focused pane: background on accent
            Assert.Equal(new Color(0x79, 0xb4, 0xcf), dark.AttributeAt(3, 3).Background);
            Assert.Contains("\u001b[48;2;28;31;37m", dark.Ansi());
        }

        using (TestTerminal light = new(new AppSettings { Theme = ThemeChoice.Light }))
        {
            Assert.Equal(new Color(0xf4, 0xf5, 0xf7), light.AttributeAt(40, 20).Background);
            Assert.EndsWith("light · English ", light.Screen()[0]);
        }

        // 16 colours: the terminal's own background and text, named colours for the rest, the selection in reverse video
        using (TestTerminal sixteen = new(env: TerminalEnv.Plain with { Depth = ColorDepth.Ansi16, DepthFrom = null }))
        {
            Assert.Equal(Color.None, sixteen.AttributeAt(40, 20).Background);
            Assert.Equal(Color.None, sixteen.AttributeAt(22, 5).Foreground);
            Assert.Equal(new Color(ColorName16.Cyan), sixteen.AttributeAt(0, 1).Foreground);
            Assert.True(sixteen.AttributeAt(3, 3).Style.HasFlag(TextStyle.Reverse));
            string ansi = sixteen.Ansi();
            Assert.Contains("\u001b[36m", ansi);
            Assert.DoesNotContain("[38;2;", ansi);
            Assert.DoesNotContain("[48;2;", ansi);
        }

        // 256 colours: Terminal.Gui writes no indexed colour, so the terminal gets the 16 colours
        using (TestTerminal indexed = new(env: TerminalEnv.Plain with { Depth = ColorDepth.Ansi256, DepthFrom = "TERM" }))
        {
            string ansi = indexed.Ansi();
            Assert.Contains("\u001b[36m", ansi);
            Assert.DoesNotContain("[38;2;", ansi);
        }

        // NO_COLOR: no colour at all, emphasis in bold and reverse video
        using (TestTerminal none = new(env: TerminalEnv.Plain with { Depth = ColorDepth.NoColor, DepthFrom = "NO_COLOR" }))
        {
            string[] screen = none.Screen();
            for (int row = 0; row < screen.Length; row++)
            {
                for (int column = 0; column < screen[row].Length; column++)
                {
                    Terminal.Gui.Drawing.Attribute cell = none.AttributeAt(column, row);
                    Assert.Equal(Color.None, cell.Foreground);
                    Assert.Equal(Color.None, cell.Background);
                }
            }

            Assert.True(none.AttributeAt(3, 3).Style.HasFlag(TextStyle.Reverse), "the focused row is in reverse video");
            Assert.True(none.AttributeAt(3, 0).Style.HasFlag(TextStyle.Bold), "the app's name is in bold");
            string ansi = none.Ansi();
            Assert.DoesNotMatch(@"\u001b\[(3[0-7]|4[0-7]|9[0-7]|10[0-7])m", ansi);
            Assert.DoesNotContain("[38;", ansi);
            Assert.DoesNotContain("[48;", ansi);
        }
    }

    [Fact]
    public void Ascii_draws_boxes_with_plus_minus_and_bar()
    {
        using (TestTerminal terminal = new(new AppSettings { Symbols = SymbolsChoice.Ascii }))
        {
            string[] screen = terminal.Screen();
            Assert.Equal("+- Pages ----------++", Start(screen[1], 21));
            Assert.Equal("| > Home           |", Start(screen[3], 20));
            Assert.Contains($"{AppInfo.AppName}  >  Home", screen[0]);
            Assert.EndsWith("dark - English ", screen[0]);
            Assert.StartsWith(" Up/Down move  Enter open", screen[23]);
            Assert.All(screen, row => Assert.True(row.All(char.IsAscii), row));

            // every page, scrolled through, and the help
            foreach (PageId page in PageList.All)
            {
                terminal.Shell.Open(page);
                terminal.Resize(80, 24);
                Assert.All(terminal.Screen(), row => Assert.True(row.All(char.IsAscii), row));
                terminal.Resize(100, 90);
                Assert.All(terminal.Screen(), row => Assert.True(row.All(char.IsAscii), row));
            }

            terminal.Type("?");
            Assert.All(terminal.Screen(), row => Assert.True(row.All(char.IsAscii), row));
        }

        // forced by the environment, whatever the setting
        using TestTerminal forced = new(env: TerminalEnv.Plain with { AsciiForced = true });
        Assert.StartsWith("+- Pages", forced.Screen()[1]);
    }
}
