/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { ReplayStats } from '../types';
import { Play, RotateCcw, X, Award, Zap, Flame, BarChart2 } from 'lucide-react';

interface StatsOverlayProps {
  stats: ReplayStats;
  onClose: () => void;
  onReplay: () => void;
}

export function StatsOverlay({ stats, onClose, onReplay }: StatsOverlayProps) {
  // Accuracy is characters / keystrokes
  const accuracy = stats.totalKeystrokes > 0 
    ? Math.max(0, Math.min(100, Math.round(((stats.totalChars) / stats.totalKeystrokes) * 100)))
    : 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 100, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 100, scale: 0.95 }}
      transition={{ type: 'spring', damping: 25, stiffness: 180 }}
      className="fixed inset-x-4 bottom-4 md:inset-x-auto md:right-4 md:bottom-4 md:w-[480px] z-50 glass-panel p-6 overflow-hidden select-none"
    >
      {/* Decorative radial lighting in card */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

      {/* Header and Close */}
      <div className="relative flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-purple-400" />
          <h3 className="text-base font-semibold text-zinc-100 tracking-tight">Replay Completed</h3>
        </div>
        <button 
          onClick={onClose}
          className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-white/5 transition-colors focus:outline-none"
          title="Dismiss statistics"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-zinc-400 mb-5 leading-relaxed">
        Sensational replay! The simulated timing engine finished typing with human-grade cognitive delays and corrected all typos. Here is your report:
      </p>

      {/* Grid of details */}
      <div className="grid grid-cols-2 gap-3 mb-6 relative">
        {/* Speed Card */}
        <div className="glass-panel-light p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-semibold text-zinc-400/80 tracking-widest">Average Speed</span>
            <Zap className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1">
            <span className="text-2xl font-mono font-bold text-white leading-none">{stats.WPM}</span>
            <span className="text-xs text-zinc-400 font-mono">WPM</span>
          </div>
        </div>

        {/* Keystrokes Card */}
        <div className="glass-panel-light p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-semibold text-zinc-400/80 tracking-widest">Total Clicks</span>
            <Flame className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1">
            <span className="text-2xl font-mono font-bold text-white leading-none">{stats.totalKeystrokes}</span>
            <span className="text-xs text-zinc-400 font-mono">strokes</span>
          </div>
        </div>

        {/* Typos Card */}
        <div className="glass-panel-light p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-semibold text-zinc-400/80 tracking-widest">Typos Corrected</span>
            <BarChart2 className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1">
            <span className="text-2xl font-mono font-bold text-white leading-none">{stats.typosCount}</span>
            <span className="text-xs text-zinc-400 font-mono">errors</span>
          </div>
        </div>

        {/* Accuracy Card */}
        <div className="glass-panel-light p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-semibold text-zinc-400/80 tracking-widest">Finger accuracy</span>
            <span className="text-xs font-bold text-indigo-400 font-mono">{accuracy}%</span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1">
            <span className="text-2xl font-mono font-bold text-white leading-none">{stats.totalChars}</span>
            <span className="text-xs text-zinc-400 font-mono">characters</span>
          </div>
        </div>
      </div>

      {/* Timing footer */}
      <div className="flex justify-between items-center text-xs text-zinc-400 pb-5 border-b border-white/5 mb-5 select-none font-mono">
        <span>ELAPSED TIME:</span>
        <span className="text-white font-bold">{stats.timeElapsed.toFixed(2)} seconds</span>
      </div>

      {/* Actions */}
      <div className="flex gap-2 relative">
        <button
          onClick={onReplay}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl text-white bg-white/5 hover:bg-white/10 active:bg-white/15 border border-white/10 hover:border-white/20 transition-all focus:outline-none"
        >
          <RotateCcw className="w-4 h-4 text-purple-400" />
          Repeat Replay
        </button>
        <button
          onClick={onClose}
          className="px-4 py-2.5 text-sm font-semibold rounded-xl text-zinc-300 hover:text-white bg-transparent hover:bg-white/5 transition-all focus:outline-none"
        >
          Dismiss
        </button>
      </div>
    </motion.div>
  );
}
