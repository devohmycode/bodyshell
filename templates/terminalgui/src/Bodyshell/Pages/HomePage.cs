using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Shell;

namespace Bodyshell.Pages;

/// <summary>The Home page: a welcome, two cards about what the template holds, and the first steps.</summary>
public sealed class HomePage : Page
{
    public HomePage(AppShell shell)
        : base(shell)
    {
        Heading(I18n.T("home.title", ("app", AppInfo.AppName)));
        Para(I18n.T("home.intro"), gap: 1);
        // @bodyshell-example card
        Append(
            new CardRow(
                new Card(Theme, I18n.T("home.card.shell.title"), I18n.T("home.card.shell.text")),
                new Card(Theme, I18n.T("home.card.theme.title"), I18n.T("home.card.theme.text"))),
            gap: 1);
        // @bodyshell-example-end
        Heading(I18n.T("home.start.title"), gap: 1);
        string[] steps = [I18n.T("home.start.rename"), I18n.T("home.start.pages"), I18n.T("home.start.test")];
        for (int i = 0; i < steps.Length; i++)
        {
            Append(new Paragraph(steps[i], Theme.Page, Theme.Page.Text, prefix: $"  {i + 1}. "));
        }
    }
}
