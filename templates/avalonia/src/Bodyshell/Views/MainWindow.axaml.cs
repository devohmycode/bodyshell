using System;
using Avalonia;
using Avalonia.Controls;
using Bodyshell.Services;

namespace Bodyshell.Views;

public partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();
        // The window follows "Reduce animations", the Material You style and the zoom (Ctrl + wheel, Ctrl +/-/0).
        Motion.Track(this);
        App.Theme.ApplyWindowClass(this);
        UiZoom.Track(this);
        // Animation effects and high contrast changed in the system while the app runs (SystemPreferences.cs).
        SystemPreferences.Watch(this);
        Opened += (_, _) => FitToScreen();
    }

    /// <summary>
    /// On a screen too small for the designed size (a 768-pixel-high laptop and its taskbar), the window opens at
    /// the size its working area allows, with its title bar on screen. A window that fits stays where it opened.
    /// </summary>
    private void FitToScreen()
    {
        if (WindowState != WindowState.Normal)
            return;
        var screen = Screens.ScreenFromWindow(this) ?? Screens.Primary;
        if (screen is null || screen.Scaling <= 0)
            return;
        var fitted = Fit(ClientSize, FrameSize ?? ClientSize, screen.WorkingArea, screen.Scaling, new Size(MinWidth, MinHeight));
        if (fitted is not { } fit)
            return;
        Width = fit.Size.Width;
        Height = fit.Size.Height;
        Position = fit.Position;
    }

    /// <summary>
    /// The client size and the position of a window whose frame is larger than its screen's working area: as large
    /// as the area allows (never under <paramref name="min"/>), centred in it, its top and left edges never outside
    /// it. Null when the window already fits. Sizes are in device-independent pixels; the area and the position are
    /// in screen pixels.
    /// </summary>
    internal static (Size Size, PixelPoint Position)? Fit(Size client, Size frame, PixelRect area, double scaling, Size min)
    {
        // What the system adds round the client area: the title bar and the borders.
        var chromeWidth = Math.Max(0, frame.Width - client.Width);
        var chromeHeight = Math.Max(0, frame.Height - client.Height);
        var roomWidth = area.Width / scaling - chromeWidth;
        var roomHeight = area.Height / scaling - chromeHeight;
        if (client.Width <= roomWidth && client.Height <= roomHeight)
            return null;
        var width = Math.Max(min.Width, Math.Min(client.Width, roomWidth));
        var height = Math.Max(min.Height, Math.Min(client.Height, roomHeight));
        var x = area.X + (int)Math.Max(0, Math.Floor((area.Width - (width + chromeWidth) * scaling) / 2));
        var y = area.Y + (int)Math.Max(0, Math.Floor((area.Height - (height + chromeHeight) * scaling) / 2));
        return (new Size(width, height), new PixelPoint(x, y));
    }
}
