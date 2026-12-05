using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Pages;
using Bodyshell.Platform;
using Bodyshell.Theming;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Shell;

/// <summary>
/// The header, one line: the app's mark and name, the page on screen, and on the right the state that matters at a
/// glance (theme, language, and the colour depth on the Appearance page).
/// </summary>
public sealed class Header : View
{
    private readonly AppShell _shell;

    public Header(AppShell shell)
    {
        _shell = shell;
        CanFocus = false;
        Height = 1;
        Width = Dim.Fill();
    }

    /// <summary>The colour depth in a word or two, as the header and the pages show it.</summary>
    public static string DepthName(ColorDepth depth) => depth switch
    {
        ColorDepth.TrueColor => "truecolor",
        ColorDepth.Ansi256 => I18n.T("depth.256"),
        ColorDepth.Ansi16 => I18n.T("depth.16"),
        _ => I18n.T("depth.none"),
    };

    protected override bool OnDrawingContent(DrawContext? context)
    {
        Theme theme = _shell.Theme;
        Theme.Ground ground = theme.Page;
        (string Text, Terminal.Gui.Drawing.Attribute Attribute)[] left =
        [
            (" ", ground.Text),
            (AppInfo.Mark, ground.Accent with { Style = ground.Accent.Style | Terminal.Gui.Drawing.TextStyle.Bold }),
            (" ", ground.Text),
            (AppInfo.AppName, ground.Bold),
            ($"  {theme.Symbols.Chevron}  ", ground.Muted),
            (PageList.Title(_shell.Current), ground.Text),
        ];
        int x = 0;
        foreach ((string text, Terminal.Gui.Drawing.Attribute attribute) in left)
        {
            SetAttribute(attribute);
            Move(x, 0);
            AddStr(text);
            x += TextTools.Width(text);
        }

        List<string> state = [_shell.Dark ? I18n.T("header.dark") : I18n.T("header.light"), I18n.NameOf(_shell.Language)];
        if (_shell.Current == PageId.Appearance)
        {
            state.Add(DepthName(_shell.Env.Depth));
        }

        string right = string.Join($" {theme.Symbols.Dot} ", state) + " ";
        if (x + TextTools.Width(right) + 2 <= Viewport.Width)
        {
            SetAttribute(ground.Muted);
            Move(Viewport.Width - TextTools.Width(right), 0);
            AddStr(right);
        }

        return true;
    }
}
