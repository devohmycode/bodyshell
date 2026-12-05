using Bodyshell.Theming;
using Terminal.Gui.Drawing;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Components;

/// <summary>A titled box on the theme's surface, with a short text: <c>┌ App shell ───┐</c>.</summary>
public sealed class Card : View, IFlowItem
{
    private readonly Paragraph _text;

    public Card(Theme theme, string title, string text)
    {
        CanFocus = false;
        SetScheme(theme.Raised.Scheme);
        Box.Frame(this, theme.Raised, title);
        Padding.Thickness = new Thickness(1, 0, 1, 0);
        _text = new Paragraph(text, theme.Raised, theme.Raised.Text);
        Add(_text);
    }

    public int Fit(int width)
    {
        Width = Math.Max(6, width);
        int rows = _text.Fit(Math.Max(1, width - 4));
        Height = rows + 2;
        return rows + 2;
    }
}

/// <summary>Cards side by side while each keeps <see cref="MinimumWidth"/> columns, else one under the other.</summary>
public sealed class CardRow : View, IFlowItem
{
    /// <summary>A card is at least this wide.</summary>
    public const int MinimumWidth = 24;

    private readonly Card[] _cards;

    public CardRow(params Card[] cards)
    {
        _cards = cards;
        CanFocus = false;
        Add(cards);
    }

    public int Fit(int width)
    {
        int perRow = width > _cards.Length * MinimumWidth ? _cards.Length : 1;
        int cardWidth = (width + 1) / perRow - 1;
        int y = 0;
        for (int first = 0; first < _cards.Length; first += perRow)
        {
            int rowHeight = 0;
            for (int i = first; i < Math.Min(first + perRow, _cards.Length); i++)
            {
                _cards[i].X = (i - first) * (cardWidth + 1);
                _cards[i].Y = y;
                rowHeight = Math.Max(rowHeight, _cards[i].Fit(cardWidth));
            }

            // One row between the cards when they are stacked.
            y += rowHeight + (first + perRow < _cards.Length ? 1 : 0);
        }

        Width = Math.Max(1, width);
        Height = Math.Max(1, y);
        return y;
    }
}
