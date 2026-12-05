using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Shell;

namespace Bodyshell.Pages;

/// <summary>The About page: name, version, runtime, terminal, settings file, licences.</summary>
public sealed class AboutPage : Page
{
    public AboutPage(AppShell shell)
        : base(shell)
    {
        string terminal = shell.Env.Terminal ?? I18n.T("about.terminal.unknown");
        (string Label, string Value)[] rows =
        [
            (I18n.T("about.name"), AppInfo.AppName),
            (I18n.T("about.version"), AppInfo.Version),
            (I18n.T("about.runtime"), I18n.T("about.runtime.value", ("dotnet", Environment.Version.ToString(2)), ("terminalgui", AppInfo.TerminalGuiVersion))),
            (I18n.T("about.terminal"), $"{terminal}, {Header.DepthName(shell.Env.Depth)}"),
            (I18n.T("about.file"), AppearancePage.SettingsFile(shell)),
            (I18n.T("about.licences"), I18n.T("about.licences.value")),
        ];
        Func<int, int> labelWidth = SettingRow.LabelWidth(rows.Select(row => row.Label));

        Heading(I18n.T("about.title"));
        for (int i = 0; i < rows.Length; i++)
        {
            Paragraph value = new(rows[i].Value, Theme.Page, Theme.Page.Text);
            Append(new SettingRow(Theme, rows[i].Label, value, hint: null, labelWidth), gap: i == 0 ? 1 : 0);
        }

        Para(I18n.T("about.made"), gap: 1, muted: true);
    }
}
