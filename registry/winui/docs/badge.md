# Badge

A small count: WinUI's InfoBadge in its Informational (neutral), Attention (accent), Success, Caution (warning) and Critical (danger) styles.

## Installing

```bash
npx create-bodyshell add badge                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/badge.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 415:

```xaml
<!-- WinUI's InfoBadge: neutral (Informational), accent (Attention), success, warning (Caution), danger (Critical). -->
<StackPanel Orientation="Horizontal" Spacing="32">
    <StackPanel Spacing="6">
        <InfoBadge HorizontalAlignment="Center" AutomationProperties.Name="{x:Bind Count('gallery.badge.drafts', 3)}" Style="{StaticResource InformationalValueInfoBadgeStyle}" Value="3" />
        <TextBlock Style="{StaticResource HintTextStyle}" Text="{x:Bind Loc.Get('gallery.badge.drafts')}" />
    </StackPanel>
    <StackPanel Spacing="6">
        <InfoBadge HorizontalAlignment="Center" AutomationProperties.Name="{x:Bind Count('gallery.badge.unread', 12)}" Style="{StaticResource AttentionValueInfoBadgeStyle}" Value="12" />
        <TextBlock Style="{StaticResource HintTextStyle}" Text="{x:Bind Loc.Get('gallery.badge.unread')}" />
    </StackPanel>
    <StackPanel Spacing="6">
        <InfoBadge HorizontalAlignment="Center" AutomationProperties.Name="{x:Bind Count('gallery.badge.passed', 8)}" Style="{StaticResource SuccessValueInfoBadgeStyle}" Value="8" />
        <TextBlock Style="{StaticResource HintTextStyle}" Text="{x:Bind Loc.Get('gallery.badge.passed')}" />
    </StackPanel>
    <StackPanel Spacing="6">
        <InfoBadge HorizontalAlignment="Center" AutomationProperties.Name="{x:Bind Count('gallery.badge.warnings', 2)}" Style="{StaticResource CautionValueInfoBadgeStyle}" Value="2" />
        <TextBlock Style="{StaticResource HintTextStyle}" Text="{x:Bind Loc.Get('gallery.badge.warnings')}" />
    </StackPanel>
    <StackPanel Spacing="6">
        <InfoBadge HorizontalAlignment="Center" AutomationProperties.Name="{x:Bind Count('gallery.badge.errors', 1)}" Style="{StaticResource CriticalValueInfoBadgeStyle}" Value="1" />
        <TextBlock Style="{StaticResource HintTextStyle}" Text="{x:Bind Loc.Get('gallery.badge.errors')}" />
    </StackPanel>
</StackPanel>
```
