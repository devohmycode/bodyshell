using System.Text;
using Terminal.Gui.Input;
using Terminal.Gui.Text;

namespace Bodyshell.Components;

/// <summary>Text measured in the terminal's cells, wrapped and cut to a width; and the keys the components share.</summary>
public static class TextTools
{
    /// <summary>The columns a text takes on screen (a wide character takes two).</summary>
    public static int Width(string text) => text.GetColumns();

    /// <summary>The text cut into lines of at most <paramref name="width"/> columns, at spaces where it can.</summary>
    public static List<string> Wrap(string text, int width)
    {
        List<string> lines = [];
        width = Math.Max(1, width);
        foreach (string paragraph in text.Split('\n'))
        {
            StringBuilder line = new();
            int used = 0;
            foreach (string word in paragraph.Split(' ', StringSplitOptions.RemoveEmptyEntries))
            {
                string rest = word;
                // A word wider than the line is cut across lines.
                while (Width(rest) > width)
                {
                    if (used > 0)
                    {
                        lines.Add(line.ToString());
                        line.Clear();
                        used = 0;
                    }

                    string head = Truncate(rest, width, string.Empty);
                    lines.Add(head);
                    rest = rest[head.Length..];
                }

                int needed = Width(rest);
                if (used > 0 && used + 1 + needed > width)
                {
                    lines.Add(line.ToString());
                    line.Clear();
                    used = 0;
                }

                if (used > 0)
                {
                    line.Append(' ');
                    used++;
                }

                line.Append(rest);
                used += needed;
            }

            lines.Add(line.ToString());
        }

        return lines;
    }

    /// <summary>The text cut to <paramref name="width"/> columns, ending with <paramref name="ellipsis"/> when it was cut.</summary>
    public static string Truncate(string text, int width, string ellipsis)
    {
        if (Width(text) <= width)
        {
            return text;
        }

        int room = Math.Max(0, width - Width(ellipsis));
        StringBuilder kept = new();
        int used = 0;
        foreach (Rune rune in text.EnumerateRunes())
        {
            int columns = Math.Max(0, rune.GetColumns());
            if (used + columns > room)
            {
                break;
            }

            kept.Append(rune.ToString());
            used += columns;
        }

        return Width(ellipsis) <= width ? kept + ellipsis : kept.ToString();
    }

    /// <summary>The text followed by the spaces that bring it to <paramref name="width"/> columns.</summary>
    public static string Pad(string text, int width) => text + new string(' ', Math.Max(0, width - Width(text)));

    /// <summary>Whether a key moves up: ↑ or k.</summary>
    public static bool IsUp(Key key) => key == Key.CursorUp || IsChar(key, 'k');

    /// <summary>Whether a key moves down: ↓ or j.</summary>
    public static bool IsDown(Key key) => key == Key.CursorDown || IsChar(key, 'j');

    /// <summary>Whether a key presses a button or ticks a box: Enter or Space.</summary>
    public static bool IsPress(Key key) => key == Key.Enter || key == Key.Space;

    /// <summary>Whether a key is this character, typed without Ctrl or Alt.</summary>
    public static bool IsChar(Key key, char character) => !key.IsCtrl && !key.IsAlt && key.AsRune.Value == character;
}
