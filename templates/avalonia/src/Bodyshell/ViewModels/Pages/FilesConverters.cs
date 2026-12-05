// Small converter of the file browser's view: the last folder of the path is bold.

using Avalonia.Data.Converters;
using Avalonia.Media;

namespace Bodyshell.ViewModels.Pages;

public static class FilesConverters
{
    public static readonly IValueConverter BoldWhen = new FuncValueConverter<bool, FontWeight>(bold =>
        bold ? FontWeight.SemiBold : FontWeight.Normal);
}
