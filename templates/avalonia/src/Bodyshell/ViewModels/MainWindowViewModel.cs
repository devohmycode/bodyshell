// The shell: the navigation items and the page they show. To add a page: a FooPageViewModel in ViewModels/Pages, a
// FooPage view in Views/Pages (ViewLocator pairs them by name), and one NavItem line in the constructor below.

using System.Reflection;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.Media;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Bodyshell.Services;
using Bodyshell.Settings;
using Bodyshell.ViewModels.Pages;

namespace Bodyshell.ViewModels;

/// <summary>
/// A page that fills the window and scrolls its own content (a file list, an editor): the shell neither scrolls it
/// nor caps its width.
/// </summary>
public interface IFillsWindow;

/// <summary>One entry of the navigation pane.</summary>
public sealed partial class NavItem(string titleKey, string iconKey, Func<ObservableObject> create, Localizer loc) : ObservableObject
{
    public string TitleKey { get; } = titleKey;

    public Geometry? Icon { get; } = Application.Current?.FindResource(iconKey) as Geometry;

    /// <summary>Builds the page's view model; pages are created again on each visit, so they start fresh.</summary>
    public Func<ObservableObject> Create { get; } = create;

    public string Title => loc[TitleKey];

    [ObservableProperty, NotifyPropertyChangedFor(nameof(ShowTitle), nameof(Tip))] private bool _collapsed;

    public bool ShowTitle => !Collapsed;

    /// <summary>The tooltip: only when the pane is folded and the title hidden.</summary>
    public string? Tip => Collapsed ? Title : null;

    public void Refresh()
    {
        OnPropertyChanged(nameof(Title));
        OnPropertyChanged(nameof(Tip));
    }
}

public sealed partial class MainWindowViewModel : ObservableObject
{
    private const double NavExpanded = 230;
    private const double NavFolded = 64;

    private readonly SettingsStore _store;
    private readonly Localizer _loc;

    public MainWindowViewModel(SettingsStore store, Localizer loc)
    {
        _store = store;
        _loc = loc;
        Items =
        [
            new NavItem("nav.home", "Icon.Home", () => new HomePageViewModel(), loc),
            // @bodyshell:if files
            new NavItem("nav.files", "Icon.Folder", () => new FilesPageViewModel(loc), loc),
            // @bodyshell:end
            // @bodyshell:if gallery
            new NavItem("nav.components", "Icon.Shapes", () => new ComponentsPageViewModel(loc), loc),
            // @bodyshell:end
            new NavItem("nav.appearance", "Icon.Palette", () => new AppearancePageViewModel(store, loc), loc),
            new NavItem("nav.about", "Icon.Info", () => new AboutPageViewModel(), loc),
        ];
        _isNavCollapsed = store.Settings.NavCollapsed;
        foreach (var item in Items)
            item.Collapsed = _isNavCollapsed;
        loc.LanguageChanged += (_, _) =>
        {
            foreach (var item in Items)
                item.Refresh();
            OnPropertyChanged(nameof(NavToggleTip));
            OnPropertyChanged(nameof(VersionText));
        };
        SelectedItem = Items[0];
    }

    public IReadOnlyList<NavItem> Items { get; }

    [ObservableProperty] private NavItem? _selectedItem;
    [ObservableProperty, NotifyPropertyChangedFor(nameof(PageScroll), nameof(PageMaxWidth))]
    private ObservableObject? _currentPage;

    /// <summary>The shell scrolls a page, unless the page scrolls itself (<see cref="IFillsWindow"/>).</summary>
    public ScrollBarVisibility PageScroll => CurrentPage is IFillsWindow ? ScrollBarVisibility.Disabled : ScrollBarVisibility.Auto;

    /// <summary>A page reads best up to 980 pixels wide; one that fills the window takes all of it.</summary>
    public double PageMaxWidth => CurrentPage is IFillsWindow ? double.PositiveInfinity : 980;

    [ObservableProperty, NotifyPropertyChangedFor(nameof(NavWidth), nameof(NavPadding), nameof(NavToggleTip))]
    private bool _isNavCollapsed;

    public double NavWidth => IsNavCollapsed ? NavFolded : NavExpanded;

    public Thickness NavPadding => IsNavCollapsed ? new Thickness(10, 18) : new Thickness(14, 18);

    public string NavToggleTip => _loc[IsNavCollapsed ? "nav.expand" : "nav.collapse"];

    public string VersionText => _loc.Format("app.version", AppVersion);

    /// <summary>The version from Directory.Build.props.</summary>
    public static string AppVersion =>
        (Assembly.GetExecutingAssembly().GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion ?? "0.0.0")
        .Split('+')[0];

    [RelayCommand]
    private void ToggleNav() => IsNavCollapsed = !IsNavCollapsed;

    partial void OnIsNavCollapsedChanged(bool value)
    {
        foreach (var item in Items)
            item.Collapsed = value;
        _store.Update(s => s.NavCollapsed = value);
    }

    partial void OnSelectedItemChanged(NavItem? value)
    {
        if (value is null)
            return;
        var old = CurrentPage;
        CurrentPage = value.Create();
        (old as IDisposable)?.Dispose();
    }

    /// <summary>Opens a page from another one (the home page's shortcuts).</summary>
    public void Navigate(string titleKey) => SelectedItem = Items.FirstOrDefault(i => i.TitleKey == titleKey) ?? SelectedItem;
}
