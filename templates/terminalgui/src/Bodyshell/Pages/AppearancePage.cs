using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Platform;
using Bodyshell.Settings;
using Bodyshell.Shell;

namespace Bodyshell.Pages;

/// <summary>
/// The Appearance page: theme, language, symbols, the colour depth (shown), the settings file and "Restore the
/// defaults". Every choice applies at once and is saved in <c>settings.toml</c>.
/// </summary>
public sealed class AppearancePage : Page
{
    private readonly Choice _theme;
    private readonly Choice _symbols;

    public AppearancePage(AppShell shell)
        : base(shell)
    {
        AppSettings settings = shell.Settings;
        string[] labels =
        [
            I18n.T("appearance.theme"),
            I18n.T("appearance.language"),
            I18n.T("appearance.symbols"),
            I18n.T("appearance.colours"),
            I18n.T("appearance.file"),
        ];
        Func<int, int> labelWidth = SettingRow.LabelWidth(labels);

        Heading(I18n.T("appearance.title"));

        // The options stand in the order of the settings' values: the option chosen is the value's number.
        // @bodyshell-example radio-group, setting-row
        _theme = Control(new Choice(
            Theme,
            [I18n.T("appearance.theme.system"), I18n.T("appearance.theme.dark"), I18n.T("appearance.theme.light")],
            (int)settings.Theme,
            option => shell.Change(current => current with { Theme = (ThemeChoice)option })));
        Append(new SettingRow(Theme, labels[0], _theme, I18n.T("appearance.theme.hint"), labelWidth), gap: 1);
        // @bodyshell-example-end

        // @bodyshell-example select
        Select language = Control(new Select(
            Theme,
            [
                I18n.T("appearance.language.system", ("language", I18n.NameOf(shell.Env.Language))),
                I18n.NameOf(Language.English),
                I18n.NameOf(Language.French),
            ],
            (int)settings.Language,
            option => shell.Change(current => current with { Language = (LanguageChoice)option })));
        Append(new SettingRow(Theme, labels[1], language, I18n.T("appearance.language.hint"), labelWidth), gap: 1);
        // @bodyshell-example-end

        _symbols = Control(new Choice(
            Theme,
            ["Unicode", "ASCII"],
            (int)settings.Symbols,
            option => shell.Change(current => current with { Symbols = (SymbolsChoice)option })));
        string symbolsHint = shell.Env.AsciiForced
            ? I18n.T("appearance.symbols.forced", ("variable", AppInfo.AsciiVariable))
            : I18n.T("appearance.symbols.hint");
        Append(new SettingRow(Theme, labels[2], _symbols, symbolsHint, labelWidth), gap: 1);

        Append(new SettingRow(Theme, labels[3], Value(Depth(shell.Env)), I18n.T("appearance.colours.hint"), labelWidth), gap: 1);
        Append(new Rule(Theme), gap: 1);
        Append(new SettingRow(Theme, labels[4], Value(SettingsFile(shell)), I18n.T("appearance.file.hint", ("variable", AppInfo.ConfigDirVariable)), labelWidth));

        // @bodyshell-example button
        Append(Control(new AppButton(I18n.T("appearance.restore"), AskToRestore)), gap: 1);
        // @bodyshell-example-end
    }

    /// <summary>The settings file as the pages show it, the home folder written <c>~</c>.</summary>
    public static string SettingsFile(AppShell shell)
    {
        if (shell.SettingsFile is not { } path)
        {
            return I18n.T("appearance.file.none");
        }

        string home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        return home.Length > 0 && path.StartsWith(home + Path.DirectorySeparatorChar, StringComparison.Ordinal)
            ? "~" + path[home.Length..]
            : path;
    }

    // The options are three columns apart on a wide page, two on a narrow one, where French needs the room.
    protected override void Arranging(int width)
    {
        _theme.Gap = width >= 90 ? 3 : 2;
        _symbols.Gap = _theme.Gap;
    }

    private static string Depth(TerminalEnv env) => env.Depth switch
    {
        ColorDepth.TrueColor => I18n.T("appearance.colours.truecolor", ("variable", env.DepthFrom ?? "COLORTERM")),
        ColorDepth.Ansi256 => I18n.T("appearance.colours.256"),
        ColorDepth.Ansi16 => I18n.T("appearance.colours.16"),
        _ => I18n.T("appearance.colours.none"),
    };

    private Paragraph Value(string text) => new(text, Theme.Page, Theme.Page.Text);

    private void AskToRestore() =>
        Shell.Confirm(
            I18n.T("appearance.restore.title"),
            I18n.T("appearance.restore.text"),
            I18n.T("appearance.restore.confirm"),
            danger: false,
            confirmed =>
            {
                if (!confirmed)
                {
                    return;
                }

                Shell.Change(current => current.Restored());
                // A notification that the settings could not be saved stays.
                if (Shell.Toast?.Kind != ToastKind.Danger)
                {
                    Shell.Notify(I18n.T("appearance.restore.done"), ToastKind.Success);
                }
            });
}
