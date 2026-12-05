using Bodyshell.Components;
using Bodyshell.Platform;
using Bodyshell.Theming;
using Terminal.Gui.App;
using Terminal.Gui.Drawing;
using Terminal.Gui.ViewBase;
using Terminal.Gui.Views;

namespace Bodyshell.Tests;

/// <summary>One component on a simulated terminal, at the top left of an empty screen, with the focus.</summary>
public sealed class ComponentHost<T> : SimulatedTerminal
    where T : View
{
    private readonly Runnable _top;
    private readonly SessionToken? _session;

    /// <param name="build">Makes the component, given the theme the host draws with.</param>
    public ComponentHost(Func<Theme, T> build, int width = 40, int height = 8, bool ascii = false, ColorDepth depth = ColorDepth.TrueColor, bool dark = true)
        : base(width, height)
    {
        Theme = new Theme(dark, depth, ascii);
        Theme.Symbols.Apply();
        App.Driver!.Force16Colors = Theme.Force16Colors;
        _top = new Runnable { BorderStyle = LineStyle.None };
        _top.SetScheme(Theme.Page.Scheme);
        View = build(Theme);
        if (View is IFlowItem item)
        {
            item.Fit(width);
        }

        _top.Add(View);
        _session = App.Begin(_top);
        if (View.CanFocus)
        {
            View.SetFocus();
        }
    }

    public Theme Theme { get; }

    /// <summary>The component.</summary>
    public T View { get; }

    protected override void Close()
    {
        if (_session is not null && _top.IsRunning)
        {
            App.End(_session);
        }

        _top.Dispose();
    }
}
