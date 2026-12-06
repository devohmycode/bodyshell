using Bodyshell.Settings;

namespace Bodyshell.Tests;

/// <summary>The settings and their file, <c>settings.toml</c>.</summary>
public class SettingsTests
{
    [Fact]
    public void The_file_keeps_every_setting_and_is_read_back()
    {
        using TempFolder folder = new("settings");
        // the folder of the file is made when it is missing
        string file = Path.Combine(folder.Path, "nested", SettingsStore.FileName);
        AppSettings settings = new() { Theme = ThemeChoice.Light, Language = LanguageChoice.French, Symbols = SymbolsChoice.Ascii, Pane = false };

        SettingsStore.Save(file, settings);

        Assert.Equal(settings, SettingsStore.Load(file));
        Assert.False(File.Exists(file + ".tmp"), "the temporary file is moved over the settings file");
        // saved again over itself
        SettingsStore.Save(file, settings with { Theme = ThemeChoice.Dark });
        Assert.Equal(ThemeChoice.Dark, SettingsStore.Load(file).Theme);
    }

    [Fact]
    public void The_file_says_the_values_each_key_takes()
    {
        string text = new AppSettings().ToToml();
        Assert.Equal(
            """
            theme = "system"      # system, dark, light
            language = "system"   # system, en, fr
            symbols = "unicode"   # unicode, ascii
            pane = true           # whether the navigation pane is unfolded

            """.ReplaceLineEndings("\n"),
            text);
        Assert.Equal(new AppSettings(), AppSettings.FromToml(text));
    }

    [Fact]
    public void A_missing_file_or_an_unknown_value_gives_the_default()
    {
        Assert.Equal(new AppSettings(), SettingsStore.Load(Path.Combine("this folder does not exist", SettingsStore.FileName)));
        Assert.Equal(new AppSettings(), AppSettings.FromToml("this is not = = toml"));
        Assert.Equal(new AppSettings(), AppSettings.FromToml(string.Empty));

        AppSettings settings = AppSettings.FromToml("theme = \"purple\"\nlanguage = \"fr\"\nsymbols = 3\npane = \"yes\"\nmore = [1, 2]\n");
        Assert.Equal(new AppSettings { Language = LanguageChoice.French }, settings);
    }

    [Fact]
    public void The_variable_points_the_settings_at_another_folder()
    {
        string elsewhere = Path.Combine(Path.GetTempPath(), "elsewhere");
        Assert.Equal(elsewhere, SettingsStore.Folder(elsewhere));

        // empty or unset: the app's folder in the user's configuration folder (%APPDATA% on Windows, ~/.config on
        // Linux, ~/Library/Application Support on macOS)
        string home = OperatingSystem.IsMacOS()
            ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Library", "Application Support")
            : Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData, Environment.SpecialFolderOption.DoNotVerify);
        string? expected = home.Length == 0 ? null : Path.Combine(home, AppInfo.ConfigFolder);
        Assert.Equal(expected, SettingsStore.Folder(string.Empty));
        Assert.Equal(expected, SettingsStore.Folder(null));
    }

    [Fact]
    public void Restoring_the_defaults_keeps_the_language_and_the_pane()
    {
        AppSettings settings = new() { Theme = ThemeChoice.Light, Language = LanguageChoice.French, Symbols = SymbolsChoice.Ascii, Pane = false };
        Assert.Equal(new AppSettings { Language = LanguageChoice.French, Pane = false }, settings.Restored());
    }
}
