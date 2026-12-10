using NetKit.Services;

namespace NetKit.Controls;

/// <summary>A label that can be removed.</summary>
public sealed class Chip
{
    public string RemoveText => Localizer.Get("chip.remove");
}
