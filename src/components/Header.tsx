/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';

interface HeaderProps {
  clockString: string;
}

export function Header({ clockString }: HeaderProps) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full pb-4 border-b border-white/5 gap-4">
      {/* Wordmark and Bio under title */}
      <div>
        <div className="flex items-center gap-3">
          <span className="text-2xl font-mono font-bold tracking-wider text-white drop-shadow-[0_0_15px_rgba(168,85,247,0.4)] selection:bg-purple-600">
            👻 GHOSTTYPE
          </span>
          <span className="px-2 py-0.5 text-[10px] uppercase font-semibold font-mono tracking-widest text-purple-300 bg-purple-500/10 border border-purple-500/20 rounded-full selection:bg-purple-600">
            v1.0.0
          </span>
        </div>
        <p className="text-xs text-zinc-400 mt-1 uppercase tracking-wider font-sans">
          Developed By <span className="text-purple-300 font-medium">Ritam</span> with love
        </p>
      </div>

      {/* Clock pill */}
      <div className="flex items-center gap-2 self-start sm:self-center">
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.04] backdrop-blur-xl border border-white/10 shadow-lg select-none">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-mono text-zinc-300 tracking-wider">
            {clockString}
          </span>
        </div>
      </div>
    </header>
  );
}
