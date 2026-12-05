// Resolves a view for a view model by naming convention:
//   Bodyshell.ViewModels.Pages.HomePageViewModel  →  Bodyshell.Views.Pages.HomePage

using System.Reflection;
using Avalonia.Controls;
using Avalonia.Controls.Templates;
using CommunityToolkit.Mvvm.ComponentModel;
using Bodyshell.Services;

namespace Bodyshell;

public sealed class ViewLocator : IDataTemplate
{
    public Control? Build(object? data)
    {
        if (data is null)
            return null;
        var name = data.GetType().FullName!
            .Replace(".ViewModels.", ".Views.", StringComparison.Ordinal)
            .Replace("ViewModel", "", StringComparison.Ordinal);
        var type = data.GetType().Assembly.GetType(name);
        if (type is null)
            return new TextBlock { Text = "View not found: " + name };
        try
        {
            return (Control)Activator.CreateInstance(type)!;
        }
        catch (Exception ex)
        {
            // Thrown from inside the content binding, this would be swallowed and leave the previous page on screen
            // with nothing in the log.
            var cause = ex is TargetInvocationException { InnerException: { } inner } ? inner : ex;
            AppLog.Error(cause, $"Could not build the {type.Name} view");
            return new TextBlock { Text = "Could not build " + type.Name + ": " + cause.Message, TextWrapping = Avalonia.Media.TextWrapping.Wrap };
        }
    }

    public bool Match(object? data) => data is ObservableObject && data.GetType().Name.EndsWith("PageViewModel", StringComparison.Ordinal);
}
