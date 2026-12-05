using CommunityToolkit.Mvvm.ComponentModel;

namespace Bodyshell.ViewModels.Pages;

/// <summary>Version and third-party licences.</summary>
public sealed partial class AboutPageViewModel : ObservableObject
{
    public string Version => MainWindowViewModel.AppVersion;

    public string Runtime => System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription;

    public sealed record Notice(string Name, string Licence, string Use);

    public IReadOnlyList<Notice> Notices { get; } =
    [
        new("Filee", "MIT", "Styles/Soft.axaml, Services/*Palette.cs, ThemeService, Motion, UiZoom, SmoothScroll"),
        new("Avalonia", "MIT", "UI framework, Fluent theme, colour picker"),
        new("CommunityToolkit.Mvvm", "MIT", "ObservableObject, RelayCommand"),
        new("Material Design Icons", "Apache-2.0", "Styles/Icons.axaml"),
        new("Lucide", "ISC", "Styles/Icons.axaml (Icon.Theme*)"),
        new("Noto Sans", "SIL OFL 1.1", "Assets/Fonts"),
    ];
}
