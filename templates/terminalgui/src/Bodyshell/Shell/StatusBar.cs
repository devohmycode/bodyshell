using Bodyshell.Components;
using Bodyshell.Theming;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Shell;

/// <summary>A key of the status bar: what to press, what it does, and how much it matters when the bar is narrow.</summary>
public readonly record struct Hint(string Key, string Action, int Weight);

/// <summary>The status bar, one line: the keys that work where the focus is, so that nobody has to guess them.</summary>
public sealed class StatusBar : View
{
    private readonly AppShell _shell;

    public StatusBar(AppShell shell)
    {
        _shell = shell;
        CanFocus = false;
        Height = 1;
        Width = Dim.Fill();
    }

    protected override bool OnDrawingContent(DrawContext? context)
    {
        Theme.Ground ground = _shell.Theme.Page;
        List<Hint> hints = [.. _shell.Hints()];

        static int Needed(List<Hint> list) =>
            1 + list.Sum(hint => TextTools.Width(hint.Key) + 1 + TextTools.Width(hint.Action)) + 2 * Math.Max(0, list.Count - 1);

        // The least useful keys leave first when the bar is too narrow.
        while (hints.Count > 0 && Needed(hints) > Viewport.Width)
        {
            int least = 0;
            for (int i = 1; i < hints.Count; i++)
            {
                if (hints[i].Weight <= hints[least].Weight)
                {
                    least = i;
                }
            }

            hints.RemoveAt(least);
        }

        int x = 1;
        foreach (Hint hint in hints)
        {
            SetAttribute(ground.Text);
            Move(x, 0);
            AddStr(hint.Key);
            x += TextTools.Width(hint.Key) + 1;
            SetAttribute(ground.Muted);
            Move(x, 0);
            AddStr(hint.Action);
            x += TextTools.Width(hint.Action) + 2;
        }

        return true;
    }
}
