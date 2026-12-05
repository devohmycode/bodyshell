using Bodyshell.Components;
using Bodyshell.Pages;
using Bodyshell.Platform;
using Bodyshell.Settings;
using Terminal.Gui.Input;

namespace Bodyshell.Tests;

/// <summary>The Appearance page: every choice applies at once and is found again at the next launch.</summary>
public class AppearanceTests
{
    [Fact]
    public void A_changed_setting_is_found_at_the_next_launch()
    {
        using TempFolder folder = new("launch");
        string file = Path.Combine(folder.Path, SettingsStore.FileName);

        using (TestTerminal first = new(SettingsStore.Load(file), settingsFile: file))
        {
            first.Shell.Open(PageId.Appearance);
            first.Press(Key.Tab, Key.CursorRight, Key.CursorRight);
            Assert.Equal(ThemeChoice.Light, first.Shell.Settings.Theme);
        }

        // the file holds the setting
        string text = File.ReadAllText(file);
        Assert.Contains("theme = \"light\"", text);
        Assert.Equal(ThemeChoice.Light, AppSettings.FromToml(text).Theme);

        // the next launch
        using TestTerminal second = new(SettingsStore.Load(file), settingsFile: file);
        Assert.EndsWith("light · English ", second.Screen()[0]);
    }

    [Fact]
    public void The_folded_pane_is_found_at_the_next_launch_too()
    {
        using TempFolder folder = new("pane");
        string file = Path.Combine(folder.Path, SettingsStore.FileName);
        using (TestTerminal first = new(settingsFile: file))
        {
            first.Screen();
            first.Press(Key.B.WithCtrl);
        }

        Assert.Contains("pane = false", File.ReadAllText(file));
        using TestTerminal second = new(SettingsStore.Load(file), settingsFile: file);
        Assert.DoesNotContain("Pages", second.Screen()[1]);
    }

    [Fact]
    public void A_settings_file_that_cannot_be_written_says_so()
    {
        using TempFolder folder = new("unwritable");
        // a file stands where the settings folder should be
        string blocker = Path.Combine(folder.Path, "blocker");
        File.WriteAllText(blocker, "not a folder");
        using TestTerminal terminal = new(settingsFile: Path.Combine(blocker, SettingsStore.FileName));
        terminal.Shell.Open(PageId.Appearance);
        terminal.Press(Key.Tab, Key.CursorRight);

        // the setting applies all the same, and a notification says it was not saved
        Assert.Equal(ThemeChoice.Dark, terminal.Shell.Settings.Theme);
        Assert.Equal(ToastKind.Danger, terminal.Shell.Toast?.Kind);
        Assert.Contains("The settings could not be saved", terminal.Shell.Toast?.Message);
    }

    [Fact]
    public void The_language_list_opens_and_chooses_with_the_keys()
    {
        using TestTerminal terminal = new(new AppSettings { Language = LanguageChoice.English }, height: 30);
        terminal.Shell.Open(PageId.Appearance);
        terminal.Press(Key.Tab, Key.CursorDown, Key.Enter);
        string open = terminal.Text();
        Assert.Contains("System (English)", open);
        Assert.Contains("▸ English", open);
        Assert.Contains("Français", open);
        // the status bar says what the keys do while the list is open
        Assert.Equal(" ↑↓ move  Enter choose  Esc close", terminal.Screen()[29].TrimEnd());

        terminal.Press(Key.CursorDown, Key.Enter);
        Assert.Equal(LanguageChoice.French, terminal.Shell.Settings.Language);
        Assert.DoesNotContain("▸ Français", terminal.Text());

        // Esc closes the list without choosing, and does not leave the control
        terminal.Press(Key.Enter, Key.CursorUp, Key.Esc);
        Assert.Equal(LanguageChoice.French, terminal.Shell.Settings.Language);
        Assert.False(terminal.Shell.PaneFocused);
    }

    [Fact]
    public void Symbols_switch_to_ascii_and_a_forced_ascii_says_why()
    {
        using (TestTerminal terminal = new())
        {
            terminal.Shell.Open(PageId.Appearance);
            terminal.Press(Key.Tab, Key.CursorDown, Key.CursorDown, Key.CursorRight);
            Assert.Equal(SymbolsChoice.Ascii, terminal.Shell.Settings.Symbols);
            Assert.StartsWith("+-", terminal.Screen()[1]);
            Assert.Contains("(*) ASCII", terminal.Text());
        }

        using TestTerminal forced = new(env: TerminalEnv.Plain with { AsciiForced = true }, width: 100, height: 30);
        forced.Shell.Open(PageId.Appearance);
        Assert.Contains($"ASCII is forced by {AppInfo.AsciiVariable}", forced.Text());
    }

    [Fact]
    public void Restoring_the_defaults_asks_first_and_says_it_is_done()
    {
        AppSettings settings = new() { Theme = ThemeChoice.Light, Symbols = SymbolsChoice.Ascii, Language = LanguageChoice.English, Pane = true };
        using TestTerminal terminal = new(settings);
        terminal.Shell.Open(PageId.Appearance);
        terminal.Press(Key.Tab.WithShift, Key.Enter);
        string asked = terminal.Text();
        Assert.Contains("Restore the defaults?", asked);
        Assert.Contains("[ Restore ]  [ Cancel ]", asked);
        Assert.Equal(" Left/Right choose  Enter confirm  Esc cancel", terminal.Screen()[23].TrimEnd());

        // the dialog starts on "Restore": Enter confirms
        terminal.Press(Key.Enter);
        Assert.Equal(new AppSettings { Language = LanguageChoice.English }, terminal.Shell.Settings);
        Assert.False(terminal.Shell.DialogOpen);
        Assert.Contains("Defaults restored", terminal.Text());
        // the focus is back on the button
        Assert.True(terminal.Shell.Page!.Controls[^1].HasFocus);

        // the notification goes away by itself
        terminal.Advance(Toast.Life - TimeSpan.FromMilliseconds(200));
        Assert.Contains("Defaults restored", terminal.Text());
        terminal.Advance(TimeSpan.FromMilliseconds(300));
        Assert.DoesNotContain("Defaults restored", terminal.Text());

        // Esc cancels
        terminal.Press(Key.Enter);
        Assert.True(terminal.Shell.DialogOpen);
        terminal.Press(Key.Esc);
        Assert.False(terminal.Shell.DialogOpen);
        Assert.DoesNotContain("Restore the defaults?", terminal.Text());
    }

    [Fact]
    public void A_click_on_the_box_opens_the_language_list()
    {
        using TestTerminal terminal = new(new AppSettings { Language = LanguageChoice.English }, width: 120, height: 40);
        terminal.Shell.Open(PageId.Appearance);
        string[] screen = terminal.Screen();
        int row = Array.FindIndex(screen, line => line.Contains("[ English", StringComparison.Ordinal));
        int column = screen[row].IndexOf("[ English", StringComparison.Ordinal);

        terminal.Click(column + 3, row);
        Assert.Contains("▸ English", terminal.Text());
        // the third value of the list: French
        terminal.Click(column + 3, row + 3);
        Assert.Equal(LanguageChoice.French, terminal.Shell.Settings.Language);
    }
}
