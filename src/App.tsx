/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Pause, 
  Square, 
  RotateCcw, 
  Share2, 
  Copy, 
  Check, 
  Video, 
  Sliders, 
  Keyboard, 
  FileText, 
  Sparkles,
  RefreshCw,
  Code2
} from 'lucide-react';

import { SpeedProfile, ReplayStats, ReplayConfig, KeystrokeAction } from './types';
import { SPEED_SETTINGS, REPLAY_PRESETS } from './data';
import { getActionQueue, detectLanguage, highlightCode } from './utils';
import { drawGhosttypeFrame } from './utils/canvasHelper';
import { Header } from './components/Header';
import { StatsOverlay } from './components/StatsOverlay';

const DEFAULT_WELCOME_TEXT = `// Welcome to GHOSTTYPE 👻
// A high-fidelity human typing replay simulator.
// Paste any block of code or text here, click Play, and watch it
// replay with natural muscle micro-errors, corrective backspaces,
// Flow bursts, and vocabulary hesitations.

const developer = "Ritam";
const release = {
  integrity: "Production-grade",
  theme: "iOS 18 Liquid Glass",
  madeWith: "Love"
};

console.log("Ideal for video guides, presentation short clips, and portfolio showcase gifs.");`;

export default function App() {
  // Config inputs
  const [rawText, setRawText] = useState(DEFAULT_WELCOME_TEXT);
  const [speedProfile, setSpeedProfile] = useState<SpeedProfile>('developer');
  const [customWPM, setCustomWPM] = useState(75);
  const [typosEnabled, setTyposEnabled] = useState(true);
  const [typoRate, setTypoRate] = useState(0.04); // Default 4%
  const [lineNumbersVisible, setLineNumbersVisible] = useState(true);

  // Playback engine states
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [currentActionIndex, setCurrentActionIndex] = useState(0);
  const [liveWPM, setLiveWPM] = useState(0);
  const [progress, setProgress] = useState(0);

  // Stats
  const [stats, setStats] = useState<ReplayStats | null>(null);
  const [showStats, setShowStats] = useState(false);

  // Recording
  const [isRecording, setIsRecording] = useState(false);
  const [showCanvasPreview, setShowCanvasPreview] = useState(false);

  // Action feedback
  const [copySuccess, setCopySuccess] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);

  // Live clock state from digital pill
  const [clockString, setClockString] = useState('12:00:00 AM UTC');

  // Refs for background timing execution
  const isPlayingRef = useRef(false);
  const isPausedRef = useRef(false);
  const timerIdRef = useRef<NodeJS.Timeout | null>(null);
  const actionsRef = useRef<KeystrokeAction[]>([]);
  const actionIdxRef = useRef(0);
  const printedTextRef = useRef('');
  const startTimeRef = useRef(0);
  const typoStrokesCountRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const playButtonRef = useRef<HTMLButtonElement | null>(null);

  const detectedLanguage = detectLanguage(rawText);

  // 1. Clock timer
  useEffect(() => {
    const formatClock = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        timeZoneName: 'short'
      };
      setClockString(new Intl.DateTimeFormat(undefined, options).format(now));
    };

    formatClock();
    const clockInterval = setInterval(formatClock, 1000);
    return () => clearInterval(clockInterval);
  }, []);

  // 2. Load presets and configurations encoded in the URL hash
  useEffect(() => {
    if (window.location.hash) {
      try {
        const hash = window.location.hash;
        if (hash.startsWith('#v1/')) {
          const encodedStr = hash.substring(4);
          const decodedJson = decodeURIComponent(escape(atob(encodedStr)));
          const payload = JSON.parse(decodedJson);
          
          if (payload.text) {
            setRawText(payload.text);
            if (payload.wpm) {
              setCustomWPM(payload.wpm);
              setSpeedProfile('custom');
            }
            if (payload.typos !== undefined) {
              setTyposEnabled(payload.typos);
            }
            if (payload.typoRate !== undefined) {
              setTypoRate(payload.typoRate);
            }
            
            // Auto play simulation after a short 1 second entry transition
            const timer = setTimeout(() => {
              playButtonRef.current?.click();
            }, 1000);
            return () => clearTimeout(timer);
          }
        }
      } catch (err) {
        console.warn("Could not decode hash configuration parameters:", err);
      }
    }
  }, []);

  // 3. Keep drawing Canvas frame whenever typedText triggers
  useEffect(() => {
    if (canvasRef.current) {
      drawCanvas();
    }
  }, [typedText, progress, liveWPM, clockString]);

  // Scroll editor to end when content appends
  useEffect(() => {
    const container = document.getElementById('replay-viewport');
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [typedText]);

  // Clean timeouts on unmount
  useEffect(() => {
    return () => {
      if (timerIdRef.current) clearTimeout(timerIdRef.current);
    };
  }, []);

  // Drawing current mirror canvas frame
  const drawCanvas = () => {
    if (!canvasRef.current) return;
    drawGhosttypeFrame(
      canvasRef.current,
      typedText,
      liveWPM,
      progress,
      detectedLanguage,
      clockString
    );
  };

  // Compile actions list and initialize playback configuration
  const handleStartReplay = () => {
    // Clear previous ticker timers
    if (timerIdRef.current) clearTimeout(timerIdRef.current);

    const activeWPM = speedProfile === 'custom' ? customWPM : SPEED_SETTINGS[speedProfile].wpm;

    const config: ReplayConfig = {
      text: rawText,
      profile: speedProfile,
      customWPM: activeWPM,
      typosEnabled: typosEnabled,
      typoRate: typoRate,
      showLineNumbers: lineNumbersVisible
    };

    // Compile entire list of keystroke objects
    const compiledActions = getActionQueue(config);
    actionsRef.current = compiledActions;
    actionIdxRef.current = 0;
    printedTextRef.current = '';
    typoStrokesCountRef.current = compiledActions.filter(a => a.isTypo).length;

    // Set engine states
    setTypedText('');
    setCurrentActionIndex(0);
    setProgress(0);
    setLiveWPM(activeWPM);
    setIsPlaying(true);
    setIsPaused(false);
    setShowStats(false);
    setStats(null);

    // Sync refs
    isPlayingRef.current = true;
    isPausedRef.current = false;
    startTimeRef.current = Date.now();

    // Start tick cycle
    scheduleNextTick();
  };

  const scheduleNextTick = () => {
    if (!isPlayingRef.current || isPausedRef.current) return;

    const actions = actionsRef.current;
    const currIdx = actionIdxRef.current;

    if (currIdx >= actions.length) {
      handleCompletePlayback();
      return;
    }

    const action = actions[currIdx];

    // Modify active screen buffers
    if (action.type === 'type') {
      printedTextRef.current += action.char ?? '';
    } else if (action.type === 'backspace') {
      printedTextRef.current = printedTextRef.current.slice(0, -1);
    }

    // Sync state values
    setTypedText(printedTextRef.current);
    const nextIdx = currIdx + 1;
    actionIdxRef.current = nextIdx;
    setCurrentActionIndex(nextIdx);

    // Compute progress % completed
    const pct = (nextIdx / actions.length) * 100;
    setProgress(pct);

    // Compute live real-time typing speed ratio (WPM)
    const elapsedSeconds = (Date.now() - startTimeRef.current) / 1000;
    if (elapsedSeconds > 1.8) {
      const computedWpm = Math.round((printedTextRef.current.length / 5) / (elapsedSeconds / 60));
      setLiveWPM(Math.max(12, Math.min(260, computedWpm)));
    } else {
      const configWpm = speedProfile === 'custom' ? customWPM : SPEED_SETTINGS[speedProfile].wpm;
      setLiveWPM(configWpm);
    }

    // Schedule next frame drawing
    timerIdRef.current = setTimeout(scheduleNextTick, action.delay);
  };

  const handleCompletePlayback = () => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    setIsPaused(false);

    // Calculate final statistics report
    const elapsedSeconds = (Date.now() - startTimeRef.current) / 1000;
    const finalWPM = Math.round((rawText.length / 5) / (elapsedSeconds / 60)) || 60;
    const totalKeystrokes = actionsRef.current.filter(a => a.type === 'type' || a.type === 'backspace').length;

    const reportStats: ReplayStats = {
      totalChars: rawText.length,
      totalKeystrokes: totalKeystrokes,
      typosCount: typoStrokesCountRef.current,
      WPM: finalWPM,
      timeElapsed: elapsedSeconds
    };

    setStats(reportStats);
    setShowStats(true);

    // Stop and save video recording if working
    if (isRecording && recorderRef.current) {
      try {
        recorderRef.current.stop();
      } catch (e) {
        console.warn("Failed to stop MediaRecorder cleanly:", e);
      }
    }
  };

  const handleTogglePause = () => {
    if (!isPlaying) return;

    if (isPaused) {
      // Resume play tick
      isPausedRef.current = false;
      setIsPaused(false);
      scheduleNextTick();
    } else {
      // Pause play tick
      isPausedRef.current = true;
      setIsPaused(true);
      if (timerIdRef.current) clearTimeout(timerIdRef.current);
    }
  };

  const handleStopReplay = () => {
    if (timerIdRef.current) clearTimeout(timerIdRef.current);
    isPlayingRef.current = false;
    isPausedRef.current = false;
    setIsPlaying(false);
    setIsPaused(false);
    setProgress(0);
    setTypedText('');

    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
    }
  };

  const handleRestartReplay = () => {
    handleStopReplay();
    // Use setTimeout so execution loop restarts on clean event loop tick
    setTimeout(handleStartReplay, 200);
  };

  // Preset chip loader
  const handleLoadPreset = (textPreset: string) => {
    handleStopReplay();
    setRawText(textPreset);
  };

  // Share URL Base64 packager
  const handleCopyShareLink = () => {
    try {
      const activeWPM = speedProfile === 'custom' ? customWPM : SPEED_SETTINGS[speedProfile].wpm;
      const configObj = {
        text: rawText,
        wpm: activeWPM,
        typos: typosEnabled,
        typoRate: typoRate
      };

      // Wrap UTF-8 strings safely for browser base64 parsing
      const jsonStr = JSON.stringify(configObj);
      const safeBase64 = btoa(unescape(encodeURIComponent(jsonStr)));
      
      const shareUrl = `${window.location.origin}${window.location.pathname}#v1/${safeBase64}`;
      navigator.clipboard.writeText(shareUrl);
      
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 2000);
    } catch (e) {
      console.warn("Could not copy share configuration:", e);
    }
  };

  // Copy raw text to clipboards
  const handleCopyOriginalText = () => {
    navigator.clipboard.writeText(rawText);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 1800);
  };

  // Canvas capture and WebM native video recorder
  const handleStartRecordingExport = () => {
    if (!canvasRef.current) {
      alert("Canvas rendering context is offline. Double-check browser specs.");
      return;
    }

    // Stop active plays before starting record context
    handleStopReplay();

    // Start record context state
    setIsRecording(true);
    setShowCanvasPreview(true);

    const stream = canvasRef.current.captureStream(24); // Smooth 24 frames/s captures
    const dataChunks: Blob[] = [];

    // Attempt recording with modern browser codec variations
    let localRecorder: MediaRecorder;
    try {
      localRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
    } catch (e1) {
      try {
        localRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      } catch (e2) {
        localRecorder = new MediaRecorder(stream);
      }
    }

    localRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        dataChunks.push(event.data);
      }
    };

    localRecorder.onstop = () => {
      const videoBlob = new Blob(dataChunks, { type: 'video/webm' });
      const videoUrl = URL.createObjectURL(videoBlob);
      
      // Auto-click trigger to download recorded video file
      const downloadAnchor = document.createElement('a');
      downloadAnchor.href = videoUrl;
      downloadAnchor.download = 'ghosttype-typing-reel.webm';
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      document.body.removeChild(downloadAnchor);

      // Clean stream configurations
      URL.revokeObjectURL(videoUrl);
      setIsRecording(false);
    };

    recorderRef.current = localRecorder;
    localRecorder.start();

    // Start typing loop
    setTimeout(() => {
      handleStartReplay();
    }, 400);
  };

  return (
    <div className="relative min-h-screen py-6 px-4 md:px-8 max-w-7xl mx-auto flex flex-col justify-between overflow-hidden font-sans">
      
      {/* 1. Kinetic animated backdrop elements */}
      <div className="absolute inset-0 -z-20 overflow-hidden pointer-events-none">
        {/* Soft slow blending drifting light circles */}
        <div className="absolute top-10 left-10 w-[420px] h-[420px] rounded-full bg-indigo-500/10 blur-[90px] animate-orb-1" />
        <div className="absolute top-1/3 right-10 w-[380px] h-[380px] rounded-full bg-purple-500/8 blur-[100px] animate-orb-2" />
        <div className="absolute bottom-10 left-1/4 w-[450px] h-[450px] rounded-full bg-blue-500/7 blur-[90px] animate-orb-3" />
      </div>

      <div className="flex-1 flex flex-col gap-6">
        {/* Header containing metadata pill and local time clock */}
        <Header clockString={clockString} />

        {/* 2. Primary layout splitter */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Main active typing playboard (Columns: 7 on wide) */}
          <section className="lg:col-span-7 flex flex-col gap-4">
            
            {/* Visual Glass Viewer Card */}
            <div className="glass-panel p-6 h-[45vh] lg:h-[55vh] flex flex-col justify-between relative overflow-hidden backdrop-blur-2xl">
              {/* Card top details ribbon */}
              <div className="flex items-center justify-between pb-3 border-b border-white/5 select-none">
                <div className="flex items-center gap-1.5">
                  <div className="flex gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-red-500/30 border border-red-500/40" />
                    <span className="w-3 h-3 rounded-full bg-yellow-500/30 border border-yellow-500/40" />
                    <span className="w-3 h-3 rounded-full bg-green-500/30 border border-green-500/40" />
                  </div>
                  <span className="text-[11px] font-mono text-zinc-500 pl-2 uppercase tracking-widest flex items-center gap-1.5">
                    <Code2 className="w-3 h-3 text-purple-400" />
                    REPLAY CANVAS ({detectedLanguage.toUpperCase()})
                  </span>
                </div>
                
                {copySuccess ? (
                  <span className="text-[11px] text-emerald-400 font-mono font-medium flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> copied!
                  </span>
                ) : (
                  <button 
                    onClick={handleCopyOriginalText}
                    className="p-1 rounded hover:bg-white/5 text-zinc-500 hover:text-zinc-300 transition-all flex items-center gap-1 text-[11px] font-mono cursor-pointer"
                    title="Copy original code blocks"
                  >
                    <Copy className="w-3.5 h-3.5" /> [Copy block]
                  </button>
                )}
              </div>

              {/* Real-time Human replay active view workspace */}
              {isPlaying ? (
                <div 
                  className="flex-1 w-full overflow-y-auto selection:bg-purple-600/30 pr-2 pt-4" 
                  id="replay-viewport"
                >
                  <div className="flex flex-col gap-1.5 font-mono text-[14px] md:text-base leading-relaxed relative">
                    {typedText.split('\n').map((line, idx, arr) => (
                      <div key={idx} className="flex items-start">
                        {lineNumbersVisible && (
                          <span className="w-8 text-zinc-600 text-right pr-4 font-mono select-none text-[12px] pt-0.5 select-none">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                        )}
                        <div className="flex-1 whitespace-pre-wrap break-all relative">
                          {highlightCode(line, detectedLanguage)}
                          {/* Pulse iOS thin vertical cursor on active final typewriter spot */}
                          {idx === arr.length - 1 && (
                            <span className="inline-block w-[2.5px] h-[18px] ml-0.5 align-middle bg-purple-500 shadow-[0_0_8px_#a855f7] cursor-blink" />
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Placeholder empty prompt */}
                    {typedText === '' && (
                      <div className="flex items-start">
                        {lineNumbersVisible && <span className="w-8 text-zinc-700 text-right pr-4 text-[12px] pt-0.5">01</span>}
                        <span className="inline-block w-[2.5px] h-[18px] align-middle bg-purple-500 shadow-[0_0_8px_#a855f7] cursor-blink" />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Composition / pasting empty prompt block guide */
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 select-none relative">
                  <div className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center text-purple-400 mb-3.5 shadow-inner">
                    <Sparkles className="w-6 h-6 animate-pulse" />
                  </div>
                  <h4 className="text-sm font-semibold text-zinc-200">Replay Station is Ready</h4>
                  <p className="text-xs text-zinc-400 max-w-xs mt-1 leading-normal">
                    Adjust speed characteristics and keystroke rate settings on the right panel, then click <strong className="text-purple-300">Play Replay</strong> to watch live.
                  </p>
                </div>
              )}

              {/* Progress and status HUD bar below display */}
              <div className="pt-3 border-t border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-2 select-none">
                {/* Visual completion progress gauge */}
                <div className="flex-1 flex items-center gap-3">
                  <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-100 shadow-[0_0_10px_rgba(168,85,247,0.3)]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-mono text-zinc-400 min-w-10 text-right">
                    {Math.round(progress)}%
                  </span>
                </div>

                <div className="flex items-center gap-3 justify-between md:justify-end text-xs font-mono">
                  <span className="text-zinc-500 uppercase tracking-wider text-[10px]">WPM LIVE:</span>
                  <span className="text-purple-300 font-bold bg-purple-500/10 px-2 py-0.5 border border-purple-500/10 rounded">
                    {liveWPM} WPM
                  </span>
                  <span className="text-zinc-500 pl-1 uppercase tracking-wider text-[10px]">Chars:</span>
                  <span className="text-zinc-300 font-semibold">
                    {typedText.length} / {rawText.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Active typing controls panel row */}
            {isPlaying && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3 backdrop-blur-2xl"
              >
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleTogglePause}
                    className="flex items-center gap-2 px-4 py-2 text-xs md:text-sm font-semibold rounded-xl text-white bg-white/5 border border-white/10 hover:border-white/20 hover:bg-white/10 transition-all"
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5 text-amber-400" />}
                    {isPaused ? 'Resume Replay' : 'Pause'}
                  </button>

                  <button
                    onClick={handleStopReplay}
                    className="flex items-center gap-2 px-4 py-2 text-xs md:text-sm font-semibold rounded-xl text-white bg-red-500/10 border border-red-500/20 hover:border-red-500/30 hover:bg-red-500/20 transition-all"
                  >
                    <Square className="w-3.5 h-3.5 text-red-500" />
                    Stop
                  </button>

                  <button
                    onClick={handleRestartReplay}
                    className="flex items-center gap-2 px-4 py-2 text-xs md:text-sm font-semibold rounded-xl text-[12px] md:text-sm text-zinc-300 bg-transparent hover:bg-white/5 rounded-xl transition-all"
                    title="Reload play queue"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
                    Restart
                  </button>
                </div>

                <div className="text-[11px] font-mono text-zinc-400/80 uppercase">
                  {isRecording ? (
                    <span className="text-red-400 font-bold flex items-center gap-1.5 animate-pulse">
                      <span className="w-2.5 h-2.5 bg-red-500 rounded-full inline-block" /> Recording Reel
                    </span>
                  ) : (
                    <span>Keystroke Actions Loaded</span>
                  )}
                </div>
              </motion.div>
            )}

            {/* Video Canvas Mirror Frame section (Toggled for recording verification) */}
            <div className={`transition-all duration-300 ${showCanvasPreview || isRecording ? 'block' : 'hidden'}`}>
              <div className="glass-panel p-4 flex flex-col gap-3">
                <div className="flex justify-between items-center text-xs pb-2 border-b border-white/5 select-none">
                  <span className="font-semibold text-zinc-300 flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-purple-400" />
                    PREVIEW VIDEO RENDER CANVAS (1080p WebM Export)
                  </span>
                  <button 
                    onClick={() => setShowCanvasPreview(false)}
                    className="text-zinc-500 hover:text-white"
                  >
                    [Hide Preview]
                  </button>
                </div>
                
                {/* Real hidden element used for direct stream captures */}
                <div className="rounded-xl overflow-hidden bg-black flex items-center justify-center p-2">
                  <canvas 
                    ref={canvasRef} 
                    width="1200" 
                    height="675" 
                    className="w-full h-auto max-w-full rounded-lg aspect-video shadow-2xl border border-white/10"
                  />
                </div>
                <p className="text-[10px] text-zinc-500 leading-normal font-sans">
                  * Note: The live canvas records natively at crisp 1200 x 675 resolutions in order to generate professional full-definition 16:9 MP4/WebM presentations.
                </p>
              </div>
            </div>

          </section>

          {/* Configuration and Controls Board (Columns: 5 on wide) */}
          <section className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Control glass board */}
            <div className="glass-panel p-6 backdrop-blur-2xl flex flex-col gap-5">
              
              <div className="border-b border-white/5 pb-3">
                <h3 className="text-base font-semibold text-white tracking-tight flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-purple-400" />
                  Configure Playback
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Adjust realistic human timing profiles and typing inputs.
                </p>
              </div>

              {/* Main text input pane */}
              <div className="flex flex-col gap-2">
                <label className="text-[11px] uppercase font-bold tracking-widest text-zinc-400 flex items-center justify-between">
                  <span>Replay Input text</span>
                  <span className="text-[10px] lowercase font-normal italic text-zinc-500 font-mono">
                    {rawText.length} characters
                  </span>
                </label>
                <div className="relative">
                  <textarea
                    value={rawText}
                    onChange={(e) => {
                      handleStopReplay();
                      setRawText(e.target.value);
                    }}
                    placeholder="Type or paste any programming code block or README introductory paragraphs..."
                    className="w-full h-44 p-4 rounded-xl text-sm font-mono bg-black/40 border border-white/10 hover:border-white/15 focus:border-purple-500/60 focus:bg-black/50 text-zinc-200 placeholder-zinc-600 focus:outline-none transition-all resize-y select-text"
                    disabled={isPlaying}
                  />
                  {isPlaying && (
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] rounded-xl flex items-center justify-center select-none cursor-not-allowed">
                      <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Pristine Lock while active</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Preset chips */}
              <div className="flex flex-col gap-2">
                <label className="text-[11px] uppercase font-bold tracking-widest text-zinc-400">
                  Try Sample templates
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {REPLAY_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleLoadPreset(p.text)}
                      className="px-2.5 py-1 text-xs font-medium rounded-lg text-zinc-400 bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 hover:border-white/10 hover:text-white transition-all cursor-pointer"
                      disabled={isPlaying}
                    >
                      {p.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Speed Preset select */}
              <div className="flex flex-col gap-2.5">
                <label className="text-[11px] uppercase font-bold tracking-widest text-zinc-400 flex items-center justify-between">
                  <span>Speed profile</span>
                  <span className="text-[10px] font-mono text-purple-300">
                    {speedProfile === 'custom' ? `${customWPM} WPM` : SPEED_SETTINGS[speedProfile].label}
                  </span>
                </label>

                {/* Segmented layout controller */}
                <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-black/40 border border-white/5 select-none text-center">
                  {(Object.keys(SPEED_SETTINGS) as SpeedProfile[]).map((prof) => {
                    const active = speedProfile === prof;
                    return (
                      <button
                        key={prof}
                        onClick={() => {
                          setSpeedProfile(prof);
                          handleStopReplay();
                        }}
                        className={`py-1.5 text-[10px] md:text-xs font-bold rounded-lg uppercase tracking-wider transition-all cursor-pointer ${
                          active 
                            ? 'bg-gradient-to-br from-indigo-500/30 to-purple-500/30 text-white border border-purple-500/30 shadow-inner' 
                            : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.02]'
                        }`}
                        title={SPEED_SETTINGS[prof].name}
                      >
                        {prof === 'developer' ? 'Code' : prof === 'caffeinated' ? 'Coffee' : prof}
                      </button>
                    );
                  })}
                </div>

                {/* Custom speed slider */}
                {speedProfile === 'custom' && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="pt-2 px-1 flex flex-col gap-1 select-none"
                  >
                    <div className="flex justify-between items-center text-xs font-mono text-zinc-500">
                      <span>PACING MULTIPLIER:</span>
                      <span className="text-white font-bold">{customWPM} WPM</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="200"
                      value={customWPM}
                      onChange={(e) => {
                        setCustomWPM(Number(e.target.value));
                        handleStopReplay();
                      }}
                      className="w-full accent-purple-500 bg-white/5 rounded-lg h-1.5 cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] font-mono text-zinc-600">
                      <span>🐢 10 WPM</span>
                      <span>⚡ 200 WPM</span>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Typo settings toggle */}
              <div className="flex flex-col gap-3 py-2 border-y border-white/5">
                <div className="flex items-center justify-between select-none p-1">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                      <Keyboard className="w-4 h-4 text-purple-400" />
                      Proximity typo engine
                    </span>
                    <span className="text-[10px] text-zinc-500">Inject adjacent key slips and correction backspaces.</span>
                  </div>
                  
                  {/* Glass slide selector toggle */}
                  <button
                    onClick={() => {
                      setTyposEnabled(!typosEnabled);
                      handleStopReplay();
                    }}
                    className={`w-11 h-6 rounded-full p-0.5 border transition-all cursor-pointer duration-300 ${
                      typosEnabled 
                        ? 'bg-purple-500/20 border-purple-500/40' 
                        : 'bg-white/[0.02] border-white/10'
                    }`}
                  >
                    <div className={`w-4.5 h-4.5 rounded-full shadow-md transition-all duration-300 ${
                      typosEnabled 
                        ? 'bg-purple-400 translate-x-5' 
                        : 'bg-zinc-600 translate-x-0'
                    }`} />
                  </button>
                </div>

                {typosEnabled && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="flex flex-col gap-1 px-1 py-1"
                  >
                    <div className="flex justify-between items-center text-[11px] font-mono text-zinc-500">
                      <span>ERROR CONVERSION RATIO:</span>
                      <span className="text-white font-bold">{Math.round(typoRate * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.01"
                      max="0.15"
                      step="0.01"
                      value={typoRate}
                      onChange={(e) => {
                        setTypoRate(Number(e.target.value));
                        handleStopReplay();
                      }}
                      className="w-full accent-purple-500 bg-white/5 rounded-lg h-1.5 cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] font-mono text-zinc-600">
                      <span>Precise (1%)</span>
                      <span>Sloppy (15%)</span>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Line number toggles */}
              <div className="flex items-center justify-between select-none p-1">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-purple-400" />
                    Editor column numbering
                  </span>
                  <span className="text-[10px] text-zinc-500">Display traditional 01, 02 sidebars in the frame.</span>
                </div>
                
                {/* Switch toggle layout */}
                <button
                  onClick={() => setLineNumbersVisible(!lineNumbersVisible)}
                  className={`w-11 h-6 rounded-full p-0.5 border transition-all cursor-pointer duration-300 ${
                    lineNumbersVisible 
                      ? 'bg-purple-500/20 border-purple-500/40' 
                      : 'bg-white/[0.02] border-white/10'
                  }`}
                >
                  <div className={`w-4.5 h-4.5 rounded-full shadow-md transition-all duration-300 ${
                    lineNumbersVisible 
                      ? 'bg-purple-400 translate-x-5' 
                      : 'bg-zinc-600 translate-x-0'
                  }`} />
                </button>
              </div>

              {/* Main action CTA Buttons */}
              <div className="flex flex-col gap-3.5 pt-2">
                {!isPlaying ? (
                  <button
                    ref={playButtonRef}
                    onClick={handleStartReplay}
                    className="w-full py-4 font-bold uppercase tracking-wider text-xs md:text-sm text-white liquid-glass-btn flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4.5 h-4.5 fill-current" />
                    Play Replay
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={handleTogglePause}
                      className="py-3 font-semibold text-xs md:text-sm text-zinc-200 bg-white/5 border border-white/10 hover:border-white/15 rounded-xl hover:bg-white/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      {isPaused ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      onClick={handleStopReplay}
                      className="py-3 font-semibold text-xs md:text-sm text-white bg-red-500/10 hover:bg-red-500/20 border border-red-500/10 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5" />
                      Abort Play
                    </button>
                  </div>
                )}

                {/* Additional sharing or recording secondary actions */}
                <div className="grid grid-cols-2 gap-2 select-none">
                  {/* Share code block in URL hash */}
                  <button
                    onClick={handleCopyShareLink}
                    className="py-2.5 px-3 border border-white/5 bg-white/[0.02] text-zinc-300 hover:text-white hover:bg-white/[0.04] rounded-xl flex items-center justify-center gap-2 text-xs font-semibold hover:border-white/10 transition-all cursor-pointer relative"
                  >
                    {shareSuccess ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        Link copied!
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4 text-purple-400" />
                        Share Replay url
                      </>
                    )}
                  </button>

                  {/* WebM High definition live recorder */}
                  <button
                    onClick={handleStartRecordingExport}
                    className={`py-2.5 px-3 border rounded-xl flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
                      isRecording 
                        ? 'bg-red-500/10 border-red-500/20 text-red-400 animate-pulse' 
                        : 'border-white/5 bg-white/[0.02] text-zinc-300 hover:text-white hover:bg-white/[0.04] hover:border-white/10'
                    }`}
                    title="Export crisp presentation video directly inside browser"
                  >
                    <Video className={`w-4 h-4 ${isRecording ? 'text-red-500' : 'text-purple-400'}`} />
                    {isRecording ? 'Recording...' : 'Record WebM'}
                  </button>
                </div>
              </div>

            </div>
          </section>

        </main>
      </div>

      {/* 3. Bottom watermark brand details */}
      <footer className="mt-8 pt-4 border-t border-white/5 flex flex-col md:flex-row md:items-center justify-between text-[11px] text-zinc-500 font-mono select-none">
        <span>GHOSTTYPE • TYPEWRITER EMULATION LAB</span>
        <span>Made with love by Ritam © 2026</span>
      </footer>

      {/* Stats modal sheet cards overlay */}
      <AnimatePresence>
        {showStats && stats && (
          <StatsOverlay
            stats={stats}
            onClose={() => {
              setShowStats(false);
              setShowCanvasPreview(false);
            }}
            onReplay={handleRestartReplay}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
