using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Shell;
using Bodyshell.Theming;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Pages;

/// <summary>
/// The pages of the navigation pane, in its order (1 … 9 open them). To add one: a value here, its title in
/// <see cref="PageList.Title"/>, its class in <see cref="PageList.Create"/>, and its file beside the others.
/// </summary>
public enum PageId
{
    Home,
    // @bodyshell:if agents
    Agent,
    // @bodyshell:end
    // @bodyshell:if gallery
    Components,
    // @bodyshell:end
    Appearance,
    About,
}

/// <summary>The pages, their titles and their classes.</summary>
public static class PageList
{
    /// <summary>Every page, in the order of the pane.</summary>
    public static IReadOnlyList<PageId> All { get; } = Enum.GetValues<PageId>();

    /// <summary>The page's place in the pane, from 0.</summary>
    public static int IndexOf(PageId page) => Math.Max(0, All.ToList().IndexOf(page));

    /// <summary>The page's name, in the pane and the header.</summary>
    public static string Title(PageId page) => page switch
    {
        PageId.Home => I18n.T("nav.home"),
        // @bodyshell:if agents
        PageId.Agent => I18n.T("nav.agent"),
        // @bodyshell:end
        // @bodyshell:if gallery
        PageId.Components => I18n.T("nav.components"),
        // @bodyshell:end
        PageId.Appearance => I18n.T("nav.appearance"),
        _ => I18n.T("nav.about"),
    };

    public static Page Create(PageId page, AppShell shell) => page switch
    {
        PageId.Home => new HomePage(shell),
        // @bodyshell:if agents
        PageId.Agent => new AgentPage(shell),
        // @bodyshell:end
        // @bodyshell:if gallery
        PageId.Components => new ComponentsPage(shell),
        // @bodyshell:end
        PageId.Appearance => new AppearancePage(shell),
        _ => new AboutPage(shell),
    };
}

/// <summary>
/// A page: a column of views, one under the other, as wide as the content area. A page builds its views once, in its
/// constructor, with <see cref="Append{T}"/>; the content area calls <see cref="Arrange"/> with its width whenever
/// that width changes, and scrolls the page when it is taller than the area.
/// </summary>
public abstract class Page : View
{
    private readonly List<(View View, int Gap, int Indent, int Height, int Width)> _rows = [];
    private readonly List<View> _controls = [];

    protected Page(AppShell shell)
    {
        Shell = shell;
        CanFocus = true;
        Width = Dim.Fill();
        Height = 1;
    }

    /// <summary>The shell: its settings, its theme, and what a page asks of it (change a setting, confirm, notify).</summary>
    protected AppShell Shell { get; }

    protected Theme Theme => Shell.Theme;

    /// <summary>The page's controls, in Tab order.</summary>
    public IReadOnlyList<View> Controls => _controls;

    /// <summary>
    /// Adds a view under the previous one, after <paramref name="gap"/> empty rows, <paramref name="indent"/> columns
    /// in. A view that is not an <see cref="IFlowItem"/> takes <paramref name="height"/> rows and, when
    /// <paramref name="width"/> is given, that many columns or the page's width if it is less.
    /// </summary>
    protected T Append<T>(T view, int gap = 0, int indent = 0, int height = 1, int width = 0)
        where T : View
    {
        _rows.Add((view, gap, indent, height, width));
        Add(view);
        return view;
    }

    /// <summary>Counts a view among the page's controls: Tab stops on it, in the order the controls are counted.</summary>
    protected T Control<T>(T control)
        where T : View, IControl
    {
        _controls.Add(control);
        return control;
    }

    /// <summary>The page's title, in bold.</summary>
    protected Paragraph Heading(string text, int gap = 0) => Append(new Paragraph(text, Theme.Page, Theme.Page.Bold), gap);

    /// <summary>A paragraph, wrapped to the width.</summary>
    protected Paragraph Para(string text, int gap = 0, bool muted = false) =>
        Append(new Paragraph(text, Theme.Page, muted ? Theme.Page.Muted : Theme.Page.Text), gap);

    /// <summary>Lays the page out for a width; returns its height.</summary>
    public int Arrange(int width)
    {
        Arranging(width);
        int y = 0;
        foreach ((View view, int gap, int indent, int height, int most) in _rows)
        {
            y += gap;
            view.X = indent;
            view.Y = y;
            int room = Math.Max(1, width - indent);
            if (view is IFlowItem item)
            {
                y += item.Fit(most > 0 ? Math.Min(most, room) : room);
                continue;
            }

            if (most > 0)
            {
                view.Width = Math.Min(most, room);
            }

            y += height;
        }

        Width = Math.Max(1, width);
        Height = Math.Max(1, y);
        return y;
    }

    /// <summary>Called before the page is laid out for a width: the place to fit a view to a wide or a narrow page.</summary>
    protected virtual void Arranging(int width)
    {
    }
    // @bodyshell:if agents

    /// <summary>
    /// Tab and Shift+Tab while the focus is in the page: true when the page moved it itself, between parts of its own
    /// (the Agent page keeps it between its composer, its conversation and an approval).
    /// </summary>
    public virtual bool MoveFocus(int direction) => false;

    /// <summary>The keys of the part of the page that has the focus, when the page names them itself; null otherwise.</summary>
    public virtual IReadOnlyList<Hint>? Hints() => null;

    /// <summary>The wheel over the page: true when a part of the page scrolled by itself (the Agent page's conversation).</summary>
    public virtual bool Wheel(int rows) => false;
    // @bodyshell:end
}
