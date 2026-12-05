using System.ComponentModel;
using Bodyshell.Services;
using Microsoft.UI.Xaml.Controls;

namespace Bodyshell.Views;

/// <summary>
/// A page whose texts follow the language. It shows a text with {x:Bind Loc.Get('home.title')}, and reads its
/// texts again when the language changes (UpdateTexts, which a page overrides with Bindings.Update()).
/// </summary>
public partial class LocalizedPage : Page
{
    public LocalizedPage()
    {
        Loaded += (_, _) => Localizer.Current.PropertyChanged += Localizer_PropertyChanged;
        Unloaded += (_, _) => Localizer.Current.PropertyChanged -= Localizer_PropertyChanged;
    }

    public Localizer Loc => Localizer.Current;

    /// <summary>Reads the page's texts again, in the new language.</summary>
    protected virtual void UpdateTexts()
    {
    }

    private void Localizer_PropertyChanged(object? sender, PropertyChangedEventArgs e) => UpdateTexts();
}
