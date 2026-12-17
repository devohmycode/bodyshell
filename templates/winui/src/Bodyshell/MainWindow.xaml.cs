using Bodyshell.Services;
using Bodyshell.Views.Pages;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Navigation;
using Windows.Graphics;

namespace Bodyshell;

public sealed partial class MainWindow : Window
{
    /// <summary>The pages of the navigation pane, by the Tag of their item.</summary>
    private static readonly Dictionary<string, Type> Pages = new()
    {
        ["home"] = typeof(HomePage),
        // @bodyshell:if gallery
        ["components"] = typeof(ComponentsPage),
        // @bodyshell:end
        ["appearance"] = typeof(AppearancePage),
        ["about"] = typeof(AboutPage),
    };

    public MainWindow()
    {
        InitializeComponent();
        ExtendsContentIntoTitleBar = true;
        SetTitleBar(AppTitleBar);
        AppWindow.SetIcon(Path.Combine(AppContext.BaseDirectory, "Assets", "Icons", "bodyshell.ico"));
        AppWindow.Resize(new SizeInt32(Scaled(1200), Scaled(780)));

        Nav.IsPaneOpen = !App.Store.Settings.NavCollapsed;
        ApplyTheme();
        App.Store.SettingsChanged += (_, _) => ApplyTheme();
        // Transparency and contrast changed in Windows while the app runs: the window's material follows at once.
        SystemPreferences.Watch(this);
        SystemPreferences.Changed += (_, _) => ApplyTheme();
        // The pane's names and the title follow the language.
        Loc.PropertyChanged += (_, _) => Bindings.Update();
        Open("home");
    }

    public Localizer Loc => Localizer.Current;

    /// <summary>Opens a page of the navigation pane by its Tag.</summary>
    public void Open(string tag)
    {
        var item = Nav.MenuItems.Concat(Nav.FooterMenuItems)
            .OfType<NavigationViewItem>()
            .FirstOrDefault(candidate => candidate.Tag as string == tag);
        if (item is not null) Nav.SelectedItem = item;
    }

    private void ApplyTheme() => ThemeService.Apply(this, Root, SolidBackground, App.Store.Settings.Theme);

    private void Nav_SelectionChanged(NavigationView sender, NavigationViewSelectionChangedEventArgs args)
    {
        if (args.SelectedItemContainer?.Tag is string tag
            && Pages.TryGetValue(tag, out var page)
            && ContentFrame.CurrentSourcePageType != page)
        {
            // With animation effects off in Windows, the new page shows at once.
            ContentFrame.Navigate(page, null, SystemPreferences.AnimationsEnabled
                ? args.RecommendedNavigationTransitionInfo
                : new Microsoft.UI.Xaml.Media.Animation.SuppressNavigationTransitionInfo());
        }
    }

    private void ContentFrame_Navigated(object sender, NavigationEventArgs e)
    {
        AppTitleBar.IsBackButtonEnabled = ContentFrame.CanGoBack;
        // Back also moves the selection of the pane to the page on screen.
        var tag = Pages.FirstOrDefault(pair => pair.Value == e.SourcePageType).Key;
        if (tag is not null && (Nav.SelectedItem as NavigationViewItem)?.Tag as string != tag) Open(tag);
    }

    private void TitleBar_BackRequested(TitleBar sender, object args)
    {
        if (ContentFrame.CanGoBack) ContentFrame.GoBack();
    }

    private void TitleBar_PaneToggleRequested(TitleBar sender, object args)
    {
        Nav.IsPaneOpen = !Nav.IsPaneOpen;
        App.Store.Remember(settings => settings.NavCollapsed = !Nav.IsPaneOpen);
    }

    /// <summary>A size in pixels of the screen the window opens on, from a size at 100 %.</summary>
    private int Scaled(int size)
    {
        var dpi = GetDpiForWindow(WinRT.Interop.WindowNative.GetWindowHandle(this));
        return (int)Math.Round(size * (dpi == 0 ? 96 : dpi) / 96.0);
    }

    [System.Runtime.InteropServices.DllImport("user32.dll")]
    private static extern uint GetDpiForWindow(IntPtr hwnd);
}
