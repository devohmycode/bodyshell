// Alert: a message inside the page (Alert.axaml). Kind picks the look and the icon; Title, Text and Actions fill it.
// Assistive technology reads the title as its name and the text as its help text.

using Avalonia;
using Avalonia.Automation;
using Avalonia.Controls;

namespace Bodyshell.Controls;

/// <summary>The four kinds of message an alert or a toast can be.</summary>
public enum AlertKind
{
    Info,
    Success,
    Warning,
    Error,
}

public partial class Alert : UserControl
{
    public static readonly StyledProperty<AlertKind> KindProperty =
        AvaloniaProperty.Register<Alert, AlertKind>(nameof(Kind));

    public static readonly StyledProperty<string?> TitleProperty =
        AvaloniaProperty.Register<Alert, string?>(nameof(Title));

    public static readonly StyledProperty<string?> TextProperty =
        AvaloniaProperty.Register<Alert, string?>(nameof(Text));

    public static readonly StyledProperty<object?> ActionsProperty =
        AvaloniaProperty.Register<Alert, object?>(nameof(Actions));

    public AlertKind Kind
    {
        get => GetValue(KindProperty);
        set => SetValue(KindProperty, value);
    }

    public string? Title
    {
        get => GetValue(TitleProperty);
        set => SetValue(TitleProperty, value);
    }

    public string? Text
    {
        get => GetValue(TextProperty);
        set => SetValue(TextProperty, value);
    }

    /// <summary>Optional buttons, shown at the end of the message.</summary>
    public object? Actions
    {
        get => GetValue(ActionsProperty);
        set => SetValue(ActionsProperty, value);
    }

    public Alert()
    {
        InitializeComponent();
        UpdateKind();
    }

    protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
    {
        base.OnPropertyChanged(change);
        if (change.Property == KindProperty)
            UpdateKind();
        else if (change.Property == TitleProperty)
            AutomationProperties.SetName(this, Title);
        else if (change.Property == TextProperty)
            AutomationProperties.SetHelpText(this, Text);
    }

    private void UpdateKind()
    {
        PseudoClasses.Set(":success", Kind == AlertKind.Success);
        PseudoClasses.Set(":warning", Kind == AlertKind.Warning);
        PseudoClasses.Set(":error", Kind == AlertKind.Error);
    }
}
