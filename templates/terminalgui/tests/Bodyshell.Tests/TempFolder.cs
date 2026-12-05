namespace Bodyshell.Tests;

/// <summary>A new empty folder under the system's temporary folder, for one test; deleted with it.</summary>
public sealed class TempFolder : IDisposable
{
    public TempFolder(string name)
    {
        Path = System.IO.Path.Combine(System.IO.Path.GetTempPath(), $"{AppInfo.ConfigFolder}-test-{name}-{Guid.NewGuid():N}");
        Directory.CreateDirectory(Path);
    }

    public string Path { get; }

    public void Dispose()
    {
        try
        {
            Directory.Delete(Path, recursive: true);
        }
        catch (IOException)
        {
            // a file still held for a moment: the system clears its temporary folder
        }
    }
}
