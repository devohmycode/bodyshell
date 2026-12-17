using System.Drawing;
using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Theming;
using Terminal.Gui.Input;

namespace Bodyshell.Shell;

/// <summary>The help: every key of the shell, in a dialog. Esc, Enter or ? closes it.</summary>
public sealed class HelpDialog : Modal
{
    public HelpDialog(Theme theme, Size screen)
        : base(theme, I18n.T("help.title"))
    {
        Symbols symbols = theme.Symbols;
        (string Key, string Action)[] rows =
        [
            ($"{symbols.UpDown}, k j", I18n.T("help.move")),
            (symbols.LeftRight, I18n.T("help.change")),
            (I18n.T("help.keys.press"), I18n.T("help.press")),
            (I18n.T("help.keys.tab"), I18n.T("help.focus")),
            ($"1 {symbols.Ellipsis} 9", I18n.T("help.number")),
            ("Ctrl+B", I18n.T("help.pane")),
            (I18n.T("key.esc"), I18n.T("help.esc")),
            ("?", I18n.T("help.help")),
            ("q, Ctrl+C", I18n.T("help.quit")),
            (I18n.T("help.keys.mouse"), I18n.T("help.mouse")),
            ("Ctrl+P", I18n.T("actions.title")),
        ];

        int width = Math.Min(76, Math.Max(20, screen.Width - 4));
        int keyWidth = rows.Max(row => TextTools.Width(row.Key)) + 2;
        int textWidth = Math.Max(1, width - 4 - keyWidth);
        int y = 1;
        foreach ((string key, string action) in rows)
        {
            Paragraph keys = new(key, theme.Raised, theme.Raised.Accent) { X = 1, Y = y };
            keys.Fit(keyWidth);
            Paragraph text = new(action, theme.Raised, theme.Raised.Text) { X = 1 + keyWidth, Y = y };
            int taken = text.Fit(textWidth);
            Add(keys, text);
            y += taken;
        }

        // An empty row before the last line, where the screen has room for it.
        if (y + 4 <= screen.Height)
        {
            y++;
        }

        Paragraph footer = new(I18n.T("help.close"), theme.Raised, theme.Raised.Muted) { X = 1, Y = y };
        footer.Fit(width - 4);
        Add(footer);

        Width = width;
        Height = Math.Min(screen.Height, y + 3);
    }

    protected override bool OnKeyDown(Key key)
    {
        if (key == Key.Esc || key == Key.Enter || TextTools.IsChar(key, '?'))
        {
            Close();
            return true;
        }

        // The help takes every key: nothing behind it moves while it is open.
        return base.OnKeyDown(key) || true;
    }
}
