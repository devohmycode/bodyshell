// A minimal log: lines go to the debugger/trace output. Swap for Microsoft.Extensions.Logging or Serilog when needed.

using System.Diagnostics;

namespace Bodyshell.Services;

internal static class AppLog
{
    public static void Warn(string message) => Trace.WriteLine("[warn] " + message);

    public static void Error(Exception ex, string message) => Trace.WriteLine($"[error] {message}: {ex}");
}
