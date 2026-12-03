[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

try {
    # 1. Try Windows GSMTC (Spotify desktop, Chrome, Edge, media players)
    [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime] | Out-Null
    [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType=WindowsRuntime] | Out-Null
    Add-Type -AssemblyName System.Runtime.WindowsRuntime -ErrorAction SilentlyContinue

    $thumbHelperCode = @"
using System;
using System.IO;
using System.Reflection;

public class WinThumbHelper {
    public static string ReadWinRtStream(object randomAccessStream) {
        if (randomAccessStream == null) return null;
        try {
            Type extType = Type.GetType("System.IO.WindowsRuntimeStreamExtensions, System.Runtime.WindowsRuntime");
            if (extType == null) {
                foreach (var a in AppDomain.CurrentDomain.GetAssemblies()) {
                    extType = a.GetType("System.IO.WindowsRuntimeStreamExtensions");
                    if (extType != null) break;
                }
            }
            if (extType == null) return null;
            MethodInfo asStreamMethod = null;
            foreach (var m in extType.GetMethods()) {
                if (m.Name == "AsStream" && m.GetParameters().Length == 1) {
                    asStreamMethod = m;
                    break;
                }
            }
            if (asStreamMethod == null) return null;
            using (var stream = (Stream)asStreamMethod.Invoke(null, new object[] { randomAccessStream })) {
                using (var ms = new MemoryStream()) {
                    stream.CopyTo(ms);
                    byte[] bytes = ms.ToArray();
                    if (bytes != null && bytes.Length > 0) {
                        return "data:image/jpeg;base64," + Convert.ToBase64String(bytes);
                    }
                }
            }
        } catch {}
        return null;
    }
}
"@
    Add-Type -TypeDefinition $thumbHelperCode -Language CSharp -ErrorAction SilentlyContinue

    $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { 
        $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' 
    })[0]

    function Invoke-WinRTAsync($winRtTask, $resultType) {
        if ($null -eq $winRtTask) { return $null }
        try {
            $asTask = $asTaskGeneric.MakeGenericMethod($resultType)
            $netTask = $asTask.Invoke($null, @($winRtTask))
            if ($netTask.Wait(1200)) {
                return $netTask.Result
            }
        } catch {}
        return $null
    }

    $mgrAsync = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()
    $mgr = Invoke-WinRTAsync $mgrAsync ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

    if ($mgr) {
        $curSession = $null
        try { $curSession = $mgr.GetCurrentSession() } catch {}

        $rawSessions = @()
        try { $rawSessions = @($mgr.GetSessions()) } catch {}

        # Filter out gaming/unrelated apps
        $sessions = @($rawSessions | Where-Object { 
            try {
                $_.SourceAppUserModelId -notmatch 'RiotGames|League|Valorant|Discord|Steam'
            } catch { $false }
        })

        # Sort so Playing sessions come first, then current active session, then Paused
        $sortedSessions = @($sessions | Sort-Object -Descending {
            try {
                $pb = $_.GetPlaybackInfo()
                if ($pb -and $pb.PlaybackStatus.ToString() -eq 'Playing') { return 100 }
                if ($curSession -and $_.SourceAppUserModelId -eq $curSession.SourceAppUserModelId) { return 50 }
                if ($pb -and $pb.PlaybackStatus.ToString() -eq 'Paused') { return 10 }
                return 0
            } catch { return 0 }
        })

        foreach ($s in $sortedSessions) {
            $app = ""
            try { $app = $s.SourceAppUserModelId } catch {}

            $p = Invoke-WinRTAsync ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
            if ($p -and ($p.Title -ne '' -or $p.Artist -ne '')) {
                $status = "Unknown"
                try {
                    $pbInfo = $s.GetPlaybackInfo()
                    if ($pbInfo) { $status = $pbInfo.PlaybackStatus.ToString() }
                } catch {}

                $timeline = $null
                try {
                    $timeline = $s.GetTimelineProperties()
                } catch {}

                $dur = if ($timeline -and $timeline.EndTime.TotalSeconds -gt 0) { [int]$timeline.EndTime.TotalSeconds } else { 180 }
                $pos = 0.0
                if ($timeline) {
                    $pos = $timeline.Position.TotalSeconds
                    if ($status -eq "Playing" -and $timeline.LastUpdatedTime.Year -gt 2000) {
                        $elapsed = ([DateTimeOffset]::UtcNow - $timeline.LastUpdatedTime).TotalSeconds
                        if ($elapsed -gt 0 -and $elapsed -lt 3600) {
                            $pos += $elapsed
                        }
                    }
                    if ($dur -gt 0 -and $pos -gt $dur) { $pos = $dur }
                    $pos = [math]::Round($pos, 2)
                }
                $isSpot = ($app -match 'spotify')

                $thumbUrl = ""
                if ($p.Thumbnail) {
                    try {
                        $stream = Invoke-WinRTAsync ($p.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
                        if ($stream) {
                            $thumbUrl = [WinThumbHelper]::ReadWinRtStream($stream)
                        }
                    } catch {}
                }

                $rawTitle = $p.Title
                $rawArtist = if ($p.Artist) { $p.Artist } else { if ($isSpot) { "Spotify" } else { "YouTube" } }
                if ($rawTitle -match '^(.*?)\s*[-\u2013\u2014]\s*(.*?)$') {
                    $rawArtist = $matches[1].Trim()
                    $rawTitle = $matches[2].Trim()
                }
                $rawTitle = $rawTitle -replace '[\u3010\u3011]', ''
                $rawTitle = $rawTitle -replace '\s*[\(\[](?:Official\s*(?:Music\s*|Lyric\s*)?Video|Official\s*Audio|Lyric\s*Video|Full\s*Lyrics?|Audio|Visualizer|Music\s*Video|MV|HD|4K|Remastered|Live\s*Session|Audio\s*Video).*?[\)\]]', ''
                $rawTitle = $rawTitle -replace '\s+(?:Official\s*(?:Music\s*|Lyric\s*)?Video|Official\s*Audio|Official\s*MV|MV|Music\s*Video)\s*$', ''
                $rawTitle = $rawTitle.Trim()

                [PSCustomObject]@{
                    hasMedia = $true
                    title = if ($rawTitle) { $rawTitle } else { $p.Title }
                    artist = $rawArtist
                    album = $p.AlbumTitle
                    appId = $app
                    status = $status
                    playing = ($status -eq "Playing")
                    position = $pos
                    duration = $dur
                    source = if ($isSpot) { 'spotify' } else { 'youtube' }
                    thumbnail = if ($thumbUrl) { $thumbUrl } else { "" }
                } | ConvertTo-Json -Compress
                exit 0
            }
        }
    }
} catch {
    # continue to desktop checks
}

# 2. Check Spotify Desktop Process Title
try {
    $spotProc = Get-Process -Name 'Spotify' -ErrorAction SilentlyContinue | Where-Object { 
        $_.MainWindowTitle -ne '' -and $_.MainWindowTitle -notmatch '^(?:Spotify Free|Spotify Premium|Spotify)$' 
    } | Select-Object -First 1

    if ($spotProc) {
        $sTitle = $spotProc.MainWindowTitle
        if ($sTitle -match '^(.*?)\s*[-\u2013\u2014]\s*(.*?)$') {
            $art = $matches[1].Trim()
            $trk = $matches[2].Trim()
            [PSCustomObject]@{
                hasMedia = $true
                title = $trk
                artist = "$art - Spotify"
                album = "Spotify"
                appId = "Spotify"
                status = "Playing"
                playing = $true
                position = 0
                duration = 180
                source = "spotify"
            } | ConvertTo-Json -Compress
            exit 0
        }
    }
} catch {
}

# 3. Check Window Titles for YouTube or Spotify in Opera, Chrome, Edge, Brave, Firefox
try {
    $code = @"
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public class WinMediaDetector {
    [DllImport("user32.dll", SetLastError = true)]
    public static extern IntPtr OpenWindowStation(string lpszWinSta, bool fInherit, uint dwDesiredAccess);

    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SetProcessWindowStation(IntPtr hWinSta);

    [DllImport("user32.dll", SetLastError = true)]
    public static extern IntPtr OpenDesktop(string lpszDesktop, uint dwFlags, bool fInherit, uint dwDesiredAccess);

    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SetThreadDesktop(IntPtr hDesktop);

    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")]
    public static extern bool EnumDesktopWindows(IntPtr hDesktop, EnumWindowsProc lpfn, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int GetWindowText(IntPtr hWnd, StringBuilder strText, int maxCount);

    public static List<string> FindWindowTitles() {
        var list = new List<string>();
        try {
            IntPtr hWinsta = OpenWindowStation("winsta0", false, 0x10000000);
            if (hWinsta != IntPtr.Zero) SetProcessWindowStation(hWinsta);
            IntPtr hDesk = OpenDesktop("default", 0, false, 0x10000000);
            if (hDesk != IntPtr.Zero) SetThreadDesktop(hDesk);

            EnumDesktopWindows(hDesk, (hWnd, lParam) => {
                StringBuilder sb = new StringBuilder(1024);
                if (GetWindowText(hWnd, sb, 1024) > 0) {
                    string t = sb.ToString().Trim();
                    if (!string.IsNullOrEmpty(t)) {
                        list.Add(t);
                    }
                }
                return true;
            }, IntPtr.Zero);
        } catch {}
        return list;
    }
}
"@
    Add-Type -TypeDefinition $code -Language CSharp -ErrorAction SilentlyContinue
    $wTitles = [WinMediaDetector]::FindWindowTitles()

    foreach ($w in $wTitles) {
        # Check YouTube tab: Opera, Chrome, Edge, Brave, Firefox, YouTube Music
        if ($w -match '^(.*?)\s*[-\u2013\u2014]\s*YouTube(?:\s*Music)?(?:\s+and\s+\d+\s+more\s+pages)?(?:\s*[-\u2013\u2014]\s*.*)?$') {
            $raw = $matches[1].Trim()
            $raw = $raw -replace '^\(\d+\)\s*', ''
            $raw = $raw -replace '^[\u25B6\u25BA]\s*', ''

            if ($raw.Length -gt 1 -and $raw -notmatch '^(?:YouTube|Home|Subscriptions|Trending|Library|History|Watch later)$') {
                # Clean video suffixes
                $clean = $raw -replace '\s*(?:\|\||//).*$', ''
                $clean = $clean -replace '\s*[\(\[](?:Official|Music Video|Audio|Video|Lyrics|Lyric Video|Full Lyrics|MV|Visualizer|HD|4K|Audio).*?[\)\]]', ''
                $clean = $clean.Trim()

                $trackTitle = $clean
                $trackArtist = "YouTube"

                if ($clean -match '^(.*?)\s*[-\u2013\u2014]\s*(.*?)$') {
                    $trackArtist = $matches[1].Trim()
                    $trackTitle = $matches[2].Trim()
                }

                [PSCustomObject]@{
                    hasMedia = $true
                    title = $trackTitle
                    artist = $trackArtist
                    album = "YouTube"
                    appId = "YouTube"
                    status = "Playing"
                    playing = $true
                    position = 0
                    duration = 180
                    source = "youtube"
                } | ConvertTo-Json -Compress
                exit 0
            }
        }
    }
} catch {
}

'{"hasMedia":false}'
