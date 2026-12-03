import { parseTrackMeta } from '@/store/music';

export interface LyricLine {
  time: number; // seconds, or -1 for unsynced plain lyrics
  text: string;
}

export interface LyricsResult {
  synced: boolean;
  lines: LyricLine[];
  instrumental?: boolean;
  trackName?: string;
  artistName?: string;
}

interface LrcLibItem {
  id: number;
  trackName?: string;
  artistName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

const lyricsCache = new Map<string, LyricsResult | null>();

const LRC_TIME_RE = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;

export function parseLrc(lrc: string): LyricLine[] {
  const out: LyricLine[] = [];
  const rawLines = lrc.split(/\r?\n/);

  for (const raw of rawLines) {
    const timestamps: number[] = [];
    let match: RegExpExecArray | null;
    LRC_TIME_RE.lastIndex = 0;

    while ((match = LRC_TIME_RE.exec(raw)) !== null) {
      const min = Number(match[1]);
      const sec = Number(match[2]);
      const fracRaw = match[3] || '0';
      const frac = Number(fracRaw) / Math.pow(10, fracRaw.length);
      timestamps.push(min * 60 + sec + frac);
    }

    if (timestamps.length === 0) continue;
    const text = raw.replace(LRC_TIME_RE, '').trim();
    if (!text) continue;

    for (const time of timestamps) {
      out.push({ time, text });
    }
  }

  out.sort((a, b) => a.time - b.time);
  return out;
}

function parsePlainLyrics(plain: string): LyricLine[] {
  return plain
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((text) => ({ time: -1, text }));
}

function toLyricsResult(item: LrcLibItem): LyricsResult | null {
  if (item.instrumental && !item.syncedLyrics && !item.plainLyrics) {
    return {
      synced: false,
      lines: [],
      instrumental: true,
      trackName: item.trackName,
      artistName: item.artistName,
    };
  }
  if (item.syncedLyrics) {
    const lines = parseLrc(item.syncedLyrics);
    if (lines.length > 0) {
      return {
        synced: true,
        lines,
        trackName: item.trackName,
        artistName: item.artistName,
      };
    }
  }
  if (item.plainLyrics) {
    const lines = parsePlainLyrics(item.plainLyrics);
    if (lines.length > 0) {
      return {
        synced: false,
        lines,
        trackName: item.trackName,
        artistName: item.artistName,
      };
    }
  }
  return null;
}

function stripExtraTitleNoise(title: string): string {
  return title
    .replace(/\s*[\(\[](?:feat\.?|ft\.?|with|prod\.?|ver\.?|version|short|full).*?[\)\]]/gi, '')
    .replace(/\s+(?:feat\.?|ft\.?)\s+.+$/i, '')
    .replace(/\s*\/\s*.*$/, '')
    .trim();
}

function pickBestCandidate(items: LrcLibItem[], duration?: number): LyricsResult | null {
  if (!Array.isArray(items) || items.length === 0) return null;

  const syncedItems = items.filter((i) => Boolean(i.syncedLyrics));
  if (syncedItems.length > 0) {
    if (duration && duration > 0) {
      syncedItems.sort(
        (a, b) =>
          Math.abs((a.duration ?? duration) - duration) -
          Math.abs((b.duration ?? duration) - duration),
      );
    }
    for (const cand of syncedItems) {
      const parsed = toLyricsResult(cand);
      if (parsed) return parsed;
    }
  }

  for (const cand of items) {
    const parsed = toLyricsResult(cand);
    if (parsed) return parsed;
  }
  return null;
}

async function queryLrcLibSearch(q: string, duration?: number, signal?: AbortSignal): Promise<LyricsResult | null> {
  const cleanQ = q.trim();
  if (!cleanQ) return null;
  const res = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(cleanQ)}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return null;
  const items = (await res.json()) as LrcLibItem[];
  return pickBestCandidate(items, duration);
}

/**
 * Fetch synced (or plain fallback) lyrics from LRCLIB for any Spotify, YouTube Music, or local track.
 */
export async function fetchLyrics(
  rawTitle: string,
  rawArtist: string,
  duration?: number,
  signal?: AbortSignal,
): Promise<LyricsResult | null> {
  const { title: cleanTitle, artist: cleanArtist } = parseTrackMeta(rawTitle, rawArtist);
  const genericArtist =
    !cleanArtist ||
    /^(youtube|spotify|unknown artist|music|media)$/i.test(cleanArtist.trim());

  const cacheKey = `${cleanArtist.toLowerCase().trim()}|${cleanTitle.toLowerCase().trim()}`;
  if (lyricsCache.has(cacheKey)) {
    return lyricsCache.get(cacheKey) ?? null;
  }

  let result: LyricsResult | null = null;

  try {
    // 1. Exact get endpoint (fastest when artist & title match)
    if (!genericArtist && cleanTitle) {
      const params = new URLSearchParams({
        artist_name: cleanArtist,
        track_name: cleanTitle,
      });
      if (duration && duration > 0) {
        params.set('duration', String(Math.round(duration)));
      }
      const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
        signal,
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const item = (await res.json()) as LrcLibItem;
        result = toLyricsResult(item);
      }
    }

    // 2. Search with "artist title"
    if (!result && !genericArtist && cleanTitle) {
      result = await queryLrcLibSearch(`${cleanArtist} ${cleanTitle}`, duration, signal);
    }

    // 3. Search with cleaned title only (important for YouTube channels / Japanese titles)
    if (!result && cleanTitle) {
      result = await queryLrcLibSearch(cleanTitle, duration, signal);
    }

    // 4. Fallback with stripped title noise (removes feat., /artist, etc.)
    const stripped = stripExtraTitleNoise(cleanTitle);
    if (!result && stripped && stripped !== cleanTitle) {
      result = await queryLrcLibSearch(
        !genericArtist ? `${cleanArtist} ${stripped}` : stripped,
        duration,
        signal,
      );
      if (!result) {
        result = await queryLrcLibSearch(stripped, duration, signal);
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return null;
  }

  lyricsCache.set(cacheKey, result);
  return result;
}

/**
 * Find the currently active lyric line index for a given playback time (in seconds).
 * Uses a +0.25s lookahead so the highlight lands right on the vocal beat.
 */
export function getActiveLyricIndex(lines: LyricLine[], currentTime: number): number {
  if (lines.length === 0) return -1;
  const target = currentTime + 0.25;
  let active = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].time <= target) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}
