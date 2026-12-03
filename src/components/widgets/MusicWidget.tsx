import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMusic } from '@/store/music';
import { useUI } from '@/store/ui';
import { fmtMMSS } from '@/lib/date';
import { fetchLyrics, getActiveLyricIndex, type LyricsResult } from '@/lib/lyrics';
import { AirPods, Bluetooth, Disc, Headphones, LyricsScreen, MusicNoteBold, Pause, Play, Skip } from '../ui/Icons';
import { contentSpring } from '@/lib/motion';

const fade = { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: contentSpring };

function fmtDotTime(sec: number): string {
  return fmtMMSS(Math.max(0, Math.floor(sec))).replace(':', '.');
}

export function MusicWidget() {
  const m = useMusic();
  const { goTo } = useUI();
  const file = useRef<HTMLInputElement>(null);
  const track = m.hasActiveMedia ? m.tracks[m.index] : null;
  const dur = m.duration || 180;
  const ratio = dur > 0 ? Math.min(1, Math.max(0, m.current / dur)) : 0;

  const [lyrics, setLyrics] = useState<LyricsResult | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  const lyricsScrollRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const isUserScrollingRef = useRef<boolean>(false);
  const scrollResumeTimerRef = useRef<number | null>(null);

  // Fetch synced lyrics whenever the active track changes
  useEffect(() => {
    if (!track) {
      setLyrics(null);
      setLyricsLoading(false);
      return;
    }

    const controller = new AbortController();
    setLyricsLoading(true);
    setLyrics(null);

    void fetchLyrics(track.name, track.artist, track.duration || dur, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setLyrics(res);
          setLyricsLoading(false);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setLyrics(null);
          setLyricsLoading(false);
        }
      });

    return () => controller.abort();
  }, [track?.id, track?.name, track?.artist, retryNonce]);

  const activeLineIndex = useMemo(() => {
    if (!lyrics || !lyrics.synced || lyrics.lines.length === 0) return -1;
    return getActiveLyricIndex(lyrics.lines, m.current);
  }, [lyrics, m.current]);

  const activeLineIndexRef = useRef<number>(activeLineIndex);
  activeLineIndexRef.current = activeLineIndex;

  const scrollToActiveLine = useCallback((instant = false) => {
    const container = lyricsScrollRef.current;
    if (!container) return;

    const currentIdx = activeLineIndexRef.current;
    const targetIdx = currentIdx < 0 ? 0 : currentIdx;
    const activeEl = lineRefs.current[targetIdx];
    if (!activeEl) {
      container.scrollTo({ top: 0, behavior: instant ? 'auto' : 'smooth' });
      return;
    }

    // Center the active (19px) lyric line consistently in the middle of the scroll viewport
    const targetTop = Math.max(
      0,
      activeEl.offsetTop - (container.clientHeight - activeEl.clientHeight) / 2,
    );
    container.scrollTo({ top: targetTop, behavior: instant ? 'auto' : 'smooth' });
  }, []);

  const handleUserScroll = useCallback(() => {
    isUserScrollingRef.current = true;
    if (scrollResumeTimerRef.current !== null) {
      window.clearTimeout(scrollResumeTimerRef.current);
    }
    scrollResumeTimerRef.current = window.setTimeout(() => {
      isUserScrollingRef.current = false;
      scrollResumeTimerRef.current = null;
      scrollToActiveLine(false);
    }, 2000);
  }, [scrollToActiveLine]);

  // Clear pending scroll-resume timer on unmount or mode change
  useEffect(() => {
    return () => {
      if (scrollResumeTimerRef.current !== null) {
        window.clearTimeout(scrollResumeTimerRef.current);
        scrollResumeTimerRef.current = null;
      }
    };
  }, []);

  // Auto-track active lyric line to the very top whenever line changes or lyrics tab opens
  useEffect(() => {
    if (m.viewMode !== 'lyrics' || !lyrics?.synced) return;
    if (isUserScrollingRef.current) return;
    const rafId = window.requestAnimationFrame(() => scrollToActiveLine(false));
    return () => window.cancelAnimationFrame(rafId);
  }, [activeLineIndex, m.viewMode, lyrics?.synced, scrollToActiveLine]);

  const picker = (
    <input ref={file} type="file" accept="audio/*" multiple hidden onChange={(e) => e.target.files && m.addFiles(e.target.files)} />
  );

  const renderModeSwitcher = (lyricsDisabled: boolean) => (
    <div className="music-seg" role="tablist" aria-label="Mode tampilan musik">
      <button
        type="button"
        role="tab"
        aria-selected={lyricsDisabled || m.viewMode === 'player'}
        aria-label="Pemutar musik"
        className={`music-seg__btn ${lyricsDisabled || m.viewMode === 'player' ? 'music-seg__btn--active' : ''}`}
        onClick={() => m.setViewMode('player')}
      >
        {(lyricsDisabled || m.viewMode === 'player') && (
          <motion.span layoutId="music-seg-pill" className="music-seg__pill" transition={contentSpring} />
        )}
        <Headphones size={22} />
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={!lyricsDisabled && m.viewMode === 'lyrics'}
        aria-label={lyricsDisabled ? 'Lirik (putar musik terlebih dahulu)' : 'Lirik tersinkron'}
        title={lyricsDisabled ? 'Putar musik terlebih dahulu untuk melihat lirik' : 'Lirik tersinkron'}
        disabled={lyricsDisabled}
        className={`music-seg__btn ${!lyricsDisabled && m.viewMode === 'lyrics' ? 'music-seg__btn--active' : ''}`}
        onClick={() => { if (!lyricsDisabled) m.setViewMode('lyrics'); }}
      >
        {!lyricsDisabled && m.viewMode === 'lyrics' && (
          <motion.span layoutId="music-seg-pill" className="music-seg__pill" transition={contentSpring} />
        )}
        <LyricsScreen size={22} />
      </button>
    </div>
  );

  return (
    <section className="widget" style={{ display: 'flex', flexDirection: 'column', padding: '6px 20px 6px', boxSizing: 'border-box' }}>
      {picker}
      <AnimatePresence mode="wait" initial={false}>
        {m.bt === 'pairing' ? (
          <motion.div key="pairing" className="music__center" {...fade}>
            <span className="bt bt--pulse"><Bluetooth /></span>
            <div className="w-title" style={{ fontSize: 20 }}>Pairing…</div>
            <span className="muted" style={{ fontSize: 13 }}>Pilih perangkat di dialog browser</span>
          </motion.div>
        ) : !m.hasActiveMedia || !track ? (
          /* ---------- Figma Node 5:2933: Empty / Before Music Playing State ---------- */
          <motion.div key="empty-figma" className="music" style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', minWidth: 0, padding: 0 }} {...fade}>
            {/* Top centered segmented toggle (Lyrics disabled before music plays) */}
            <div className="music-nav">
              {renderModeSwitcher(true)}
            </div>

            <div className="music__top" style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minWidth: 0, overflow: 'hidden' }}>
              {/* Clean light-gray squircle placeholder (Figma 5:2933) */}
              <div
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: 24,
                  backgroundColor: '#D9D9D9',
                  flexShrink: 0,
                }}
              />

              <div className="music__meta" style={{ minWidth: 0, flex: '1 1 0%', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <b style={{ fontSize: 18, fontWeight: 700, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block', width: '100%', lineHeight: 1.25 }}>Name Song</b>
                <span style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.7)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 3, display: 'block', width: '100%' }}>name producer</span>
              </div>

              {/* Bluetooth / AirPods Button (Figma 5:2933 dark gray circle) */}
              <motion.button
                className="icon-btn"
                whileTap={{ scale: 0.92 }}
                onClick={() => goTo('bluetooth')}
                aria-label={m.btEnabled ? (m.btConnected ? `Bluetooth Terhubung: ${m.btName}` : 'Bluetooth Aktif') : 'Bluetooth Nonaktif'}
                title={m.btEnabled ? (m.btConnected ? `Terhubung: ${m.btName}` : 'Bluetooth Aktif') : 'Bluetooth Nonaktif'}
                style={{
                  marginLeft: 'auto',
                  flexShrink: 0,
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  backgroundColor: 'var(--fill)',
                  color: m.btEnabled ? 'var(--label)' : 'var(--quaternary-label)',
                  border: 'none',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  opacity: m.btEnabled ? 1 : 0.45,
                  transition: 'background 0.2s, color 0.2s',
                }}
              >
                {m.btConnected ? <AirPods size={20} /> : <Bluetooth size={20} />}
              </motion.button>
            </div>

            {/* Inline empty track bar 00.00 ─────── 00.00 (Figma 5:2933) */}
            <div className="music-bar-inline">
              <span className="music-bar-inline__time" style={{ color: 'rgba(255, 255, 255, 0.38)' }}>00.00</span>
              <div
                style={{
                  height: 3,
                  flex: 1,
                  borderRadius: 10,
                  backgroundColor: 'rgba(255, 255, 255, 0.24)',
                }}
              />
              <span className="music-bar-inline__time" style={{ color: 'rgba(255, 255, 255, 0.38)' }}>00.00</span>
            </div>

            {/* Play controls (Figma 5:2933 clean white controls) */}
            <div className="music__ctrl" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26 }}>
              <button className="icon-btn" onClick={m.prev} aria-label="Sebelumnya" style={{ color: '#ffffff' }}>
                <Skip dir="prev" size={24} />
              </button>
              <button
                className="icon-btn"
                onClick={m.toggle}
                aria-label="Putar musik"
                style={{
                  width: 46,
                  height: 46,
                  background: 'transparent',
                  color: '#ffffff',
                }}
              >
                <Play size={28} />
              </button>
              <button className="icon-btn" onClick={m.next} aria-label="Berikutnya" style={{ color: '#ffffff' }}>
                <Skip size={24} />
              </button>
            </div>
          </motion.div>
        ) : m.viewMode === 'lyrics' ? (
          /* ---------- Active Lyrics State (Figma Node 244:2743) ---------- */
          <motion.div key="lyrics-active" className="music-lyrics" {...fade}>
            {/* Top row: mini cover (36x36) | segmented toggle | current timestamp */}
            <div className="music-nav music-nav--lyrics">
              <motion.button
                type="button"
                className="music-mini-cover"
                whileTap={{ scale: 0.92 }}
                onClick={m.toggle}
                aria-label={m.playing ? 'Jeda musik' : 'Putar musik'}
                title={`${track.name} — ${track.artist} (klik untuk ${m.playing ? 'jeda' : 'putar'})`}
              >
                {track.thumbnail ? (
                  <img src={track.thumbnail} alt={track.name} />
                ) : (
                  <Disc size={18} color="rgba(255, 255, 255, 0.55)" />
                )}
              </motion.button>

              {renderModeSwitcher(false)}

              <span className="music-nav__time">{fmtDotTime(m.current)}</span>
            </div>

            {/* Masked Lyrics Scroll Area (height: 180px) */}
            <div
              ref={lyricsScrollRef}
              className="music-lyrics__scroll"
              onWheel={handleUserScroll}
              onTouchStart={handleUserScroll}
              onTouchMove={handleUserScroll}
            >
              <div className="music-lyrics__inner">
                <div className="music-lyrics__note" aria-hidden="true">
                  <MusicNoteBold size={22} />
                </div>

                {lyricsLoading ? (
                  <p className="music-lyrics__status">Mencari lirik untuk {track.name}…</p>
                ) : lyrics?.instrumental ? (
                  <p className="music-lyrics__status">Musik instrumental</p>
                ) : !lyrics || lyrics.lines.length === 0 ? (
                  <div className="music-lyrics__empty">
                    <p className="music-lyrics__status">Lirik belum tersedia untuk lagu ini.</p>
                    <button
                      type="button"
                      className="chip"
                      onClick={() => setRetryNonce((n) => n + 1)}
                      style={{ alignSelf: 'flex-start', fontSize: 12, padding: '5px 10px' }}
                    >
                      Coba cari lagi
                    </button>
                  </div>
                ) : (
                  <>
                    {!lyrics.synced && (
                      <span className="music-lyrics__unsynced">Lirik tidak tersinkron · gulir manual</span>
                    )}
                    {lyrics.lines.map((line, i) => {
                      const isActive = lyrics.synced ? i === (activeLineIndex === -1 ? 0 : activeLineIndex) : i === 0;
                      const isPast = lyrics.synced && activeLineIndex > i;
                      return (
                        <button
                          key={`${line.time}-${i}`}
                          ref={(el) => { lineRefs.current[i] = el; }}
                          type="button"
                          className={`music-lyrics__line ${isActive ? 'music-lyrics__line--active' : ''} ${isPast ? 'music-lyrics__line--past' : ''}`}
                          onClick={() => {
                            if (lyrics.synced && !m.isOSMedia && dur > 0) {
                              m.seek(Math.min(1, Math.max(0, line.time / dur)));
                            }
                          }}
                        >
                          {line.text}
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          /* ---------- Active Media Playing State (Figma Node 5:2927) ---------- */
          <motion.div key="player-active" className="music" style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', minWidth: 0, padding: 0 }} {...fade}>
            {/* Top centered segmented toggle (Figma 5:2927) */}
            <div className="music-nav">
              {renderModeSwitcher(false)}
            </div>

            <div className="music__top" style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minWidth: 0, overflow: 'hidden' }}>
              <motion.div
                className="music__cover"
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: 24,
                  flexShrink: 0,
                  background: track.thumbnail ? '#1b1b1b' : '#383838',
                  boxShadow: 'none',
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'grid',
                  placeItems: 'center',
                }}
                animate={{ scale: m.playing ? 1 : 0.95 }}
                transition={contentSpring}
              >
                {track.thumbnail ? (
                  <img
                    src={track.thumbnail}
                    alt={track.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      placeItems: 'center',
                      width: '100%',
                      height: '100%',
                      background: '#383838',
                    }}
                  >
                    <Disc size={36} color="rgba(255, 255, 255, 0.45)" />
                  </div>
                )}

                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 60%)',
                    pointerEvents: 'none',
                  }}
                />
              </motion.div>

              <div className="music__meta" style={{ minWidth: 0, flex: '1 1 0%', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <b
                  title={track.name}
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    color: '#ffffff',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    display: 'block',
                    lineHeight: 1.25,
                    width: '100%',
                  }}
                >
                  {track.name}
                </b>
                <span
                  title={track.artist}
                  style={{
                    display: 'block',
                    fontSize: 13,
                    color: 'rgba(255, 255, 255, 0.7)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    marginTop: 3,
                    width: '100%',
                  }}
                >
                  {track.artist}
                </span>
              </div>

              {/* Bluetooth / AirPods Button (Figma 5:2927 solid blue circle when connected) */}
              <motion.button
                className="icon-btn"
                whileTap={{ scale: 0.92 }}
                onClick={() => goTo('bluetooth')}
                aria-label={m.btEnabled ? (m.btConnected ? `Bluetooth Terhubung: ${m.btName}` : 'Bluetooth Aktif') : 'Bluetooth Nonaktif'}
                title={m.btEnabled ? (m.btConnected ? `Terhubung: ${m.btName}` : 'Bluetooth Aktif') : 'Bluetooth Nonaktif'}
                style={{
                  marginLeft: 'auto',
                  flexShrink: 0,
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  backgroundColor: m.btEnabled ? (m.btConnected ? 'var(--system-blue)' : 'var(--secondary-fill)') : 'var(--tertiary-fill)',
                  color: m.btEnabled ? 'var(--label)' : 'var(--quaternary-label)',
                  border: m.btEnabled && m.btConnected ? 'none' : '0.5px solid var(--separator)',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  opacity: m.btEnabled ? 1 : 0.45,
                  transition: 'background 0.2s, color 0.2s, border-color 0.2s',
                }}
              >
                {m.btConnected ? <AirPods size={20} /> : <Bluetooth size={20} />}
              </motion.button>
            </div>

            {/* Inline progress bar with timestamps left & right (Figma 5:2927) */}
            <div className="music-bar-inline">
              <span className="music-bar-inline__time">{fmtDotTime(m.current)}</span>
              <input
                className="range"
                type="range"
                min={0}
                max={1000}
                aria-label="Posisi lagu"
                value={Math.round(ratio * 1000)}
                style={{ ['--p' as string]: `${ratio * 100}%` }}
                onChange={(e) => m.seek(Number(e.target.value) / 1000)}
              />
              <span className="music-bar-inline__time">{fmtDotTime(dur)}</span>
            </div>

            <div className="music__ctrl" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26 }}>
              <button className="icon-btn" onClick={m.prev} aria-label="Sebelumnya" style={{ color: '#ffffff' }}>
                <Skip dir="prev" size={24} />
              </button>
              <button
                className="icon-btn"
                onClick={m.toggle}
                aria-label={m.playing ? 'Jeda' : 'Putar'}
                style={{
                  width: 46,
                  height: 46,
                  background: 'transparent',
                  color: '#ffffff',
                }}
              >
                {m.playing ? <Pause size={28} /> : <Play size={28} />}
              </button>
              <button className="icon-btn" onClick={m.next} aria-label="Berikutnya" style={{ color: '#ffffff' }}>
                <Skip size={24} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
