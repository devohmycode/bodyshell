using System.Reflection;
using System.Runtime.InteropServices;
using Bodyshell.Services;
using Bodyshell.Views;
using Microsoft.UI.Xaml.Controls;

namespace Bodyshell.Views.Pages;

public sealed partial class AboutPage : LocalizedPage
{
    public AboutPage()
    {
        InitializeComponent();
    }

    protected override void UpdateTexts() => Bindings.Update();

    /// <summary>The app's version, from &lt;Version&gt; in Directory.Build.props.</summary>
    public string Version { get; } =
        (Assembly.GetExecutingAssembly().GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion ?? "0.0.0")
        .Split('+')[0];

    public string Runtime { get; } = RuntimeInformation.FrameworkDescription;

    public string System { get; } = $"{RuntimeInformation.OSDescription} ({RuntimeInformation.OSArchitecture})";

    public string SettingsFile { get; } = App.Store.FilePath;
}
