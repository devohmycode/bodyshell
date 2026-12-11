# Table

Avalonia's TableView (read-only, Avalonia 12.1): the header stays in sight while the rows scroll, a click or Space on a header sorts by its column through TableSort, Tab goes through the headers and then to the rows as one stop (TableKeyboard), and the mouse and the arrows select a row.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/table.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Controls/TableKeyboard.cs`
- `Controls/TableSort.cs`
- `Styles/Table.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/Table.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 239:

```axaml
<Border Grid.Column="2" Classes="card">
  <StackPanel Spacing="8">
    <TextBlock Classes="label" Text="{DynamicResource components.name.table}" />
    <!-- Avalonia's TableView: the header stays while the rows scroll, the mouse and the arrows select a row. Each
         header is a button that sorts by its column (TableSort.cs). The columns read the rows (x:DataType). -->
    <TableView x:Name="FileTable" Height="190" ItemsSource="{Binding Files}" SelectedItem="{Binding SelectedFile}"
               AutomationProperties.Name="{DynamicResource components.name.table}">
      <TableView.Columns>
        <TableViewColumn Width="2*" x:DataType="vm:SampleFile" Binding="{Binding Name}">
          <TableViewColumn.Header>
            <Button Classes="sort" x:DataType="vm:ComponentsPageViewModel" Command="{Binding SortCommand}" CommandParameter="name"
                    AutomationProperties.Name="{DynamicResource components.table.name}">
              <StackPanel Orientation="Horizontal" Spacing="4">
                <TextBlock Text="{DynamicResource components.table.name}" />
                <PathIcon Classes="sort" Data="{StaticResource Icon.ChevronUp}" IsVisible="{Binding NameSort.IsAscending}" />
                <PathIcon Classes="sort" Data="{StaticResource Icon.ChevronDown}" IsVisible="{Binding NameSort.IsDescending}" />
              </StackPanel>
            </Button>
          </TableViewColumn.Header>
        </TableViewColumn>
        <TableViewColumn Width="*" x:DataType="vm:SampleFile" Binding="{Binding Kind}">
          <TableViewColumn.Header>
            <Button Classes="sort" x:DataType="vm:ComponentsPageViewModel" Command="{Binding SortCommand}" CommandParameter="kind"
                    AutomationProperties.Name="{DynamicResource components.table.kind}">
              <StackPanel Orientation="Horizontal" Spacing="4">
                <TextBlock Text="{DynamicResource components.table.kind}" />
                <PathIcon Classes="sort" Data="{StaticResource Icon.ChevronUp}" IsVisible="{Binding KindSort.IsAscending}" />
                <PathIcon Classes="sort" Data="{StaticResource Icon.ChevronDown}" IsVisible="{Binding KindSort.IsDescending}" />
              </StackPanel>
            </Button>
          </TableViewColumn.Header>
        </TableViewColumn>
        <TableViewColumn Width="*" x:DataType="vm:SampleFile" Binding="{Binding SizeText}" HorizontalContentAlignment="Right">
          <TableViewColumn.Header>
            <Button Classes="sort" x:DataType="vm:ComponentsPageViewModel" Command="{Binding SortCommand}" CommandParameter="size"
                    AutomationProperties.Name="{DynamicResource components.table.size}">
              <StackPanel Orientation="Horizontal" Spacing="4">
                <TextBlock Text="{DynamicResource components.table.size}" />
                <PathIcon Classes="sort" Data="{StaticResource Icon.ChevronUp}" IsVisible="{Binding SizeSort.IsAscending}" />
                <PathIcon Classes="sort" Data="{StaticResource Icon.ChevronDown}" IsVisible="{Binding SizeSort.IsDescending}" />
              </StackPanel>
            </Button>
          </TableViewColumn.Header>
        </TableViewColumn>
        <TableViewColumn Width="1.4*" x:DataType="vm:SampleFile" Binding="{Binding ModifiedText}">
          <TableViewColumn.Header>
            <Button Classes="sort" x:DataType="vm:ComponentsPageViewModel" Command="{Binding SortCommand}" CommandParameter="modified"
                    AutomationProperties.Name="{DynamicResource components.table.modified}">
              <StackPanel Orientation="Horizontal" Spacing="4">
                <TextBlock Text="{DynamicResource components.table.modified}" />
                <PathIcon Classes="sort" Data="{StaticResource Icon.ChevronUp}" IsVisible="{Binding ModifiedSort.IsAscending}" />
                <PathIcon Classes="sort" Data="{StaticResource Icon.ChevronDown}" IsVisible="{Binding ModifiedSort.IsDescending}" />
              </StackPanel>
            </Button>
          </TableViewColumn.Header>
        </TableViewColumn>
      </TableView.Columns>
    </TableView>
  </StackPanel>
</Border>
```
