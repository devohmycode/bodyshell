// Whether the operating system asks for fewer animations (Windows: Settings → Accessibility → Visual effects →
// Animation effects). Other systems report "no preference" here; add their own checks when you target them.

using System.Runtime.InteropServices;

namespace Bodyshell.Services;

internal static class SystemMotion
{
    private const uint SPI_GETCLIENTAREAANIMATION = 0x1042;

    [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool SystemParametersInfo(uint action, uint param, [MarshalAs(UnmanagedType.Bool)] out bool value, uint winIni);

    public static bool PrefersReduced()
    {
        if (!OperatingSystem.IsWindows())
            return false;
        try
        {
            return SystemParametersInfo(SPI_GETCLIENTAREAANIMATION, 0, out var animations, 0) && !animations;
        }
        catch (Exception ex) when (ex is DllNotFoundException or EntryPointNotFoundException)
        {
            return false;
        }
    }
}
