/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { KeystrokeAction, ReplayConfig } from './types';
import { QWERTY_NEIGHBORS, SPEED_SETTINGS } from './data';

/**
 * Highly realistic typing action compiler. Generates a queue of keystroke operations
 * representing character entry, typographical slips, and snappier deletion speeds.
 */
export function getActionQueue(config: ReplayConfig): KeystrokeAction[] {
  const { text, profile, customWPM, typosEnabled, typoRate } = config;
  
  const wpm = profile === 'custom' ? customWPM : SPEED_SETTINGS[profile].wpm;
  // Compute average delay base in miliseconds
  const baseDelay = 12000 / wpm;
  const actions: KeystrokeAction[] = [];
  
  // Custom helper to generate uniform or box-muller timing variance
  function getDelay(base: number, variance = 0.3): number {
    let u = 0, v = 0;
    while(u === 0) u = Math.random(); 
    while(v === 0) v = Math.random();
    let num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    num = num / 10.0 + 0.5; // Translate to 0 -> 1 approx
    if (num > 1 || num < 0) return base; // out-of-bound fallback
    const noise = 1 + (num - 0.5) * 2 * variance;
    return base * noise;
  }

  // Get nearest adjacent character on standard keyboard layouts
  function getAdjacentChar(char: string): string {
    const isUpper = char === char.toUpperCase() && char !== char.toLowerCase();
    const cleanLower = char.toLowerCase();
    const neighbors = QWERTY_NEIGHBORS[cleanLower];
    if (!neighbors) {
      return char === ' ' ? 'v' : 's'; // adjacent thumb clicks for spacebar
    }
    const index = Math.floor(Math.random() * neighbors.length);
    const picked = neighbors[index];
    return isUpper ? picked.toUpperCase() : picked;
  }

  let i = 0;
  let burstRemaining = 0;
  
  while (i < text.length) {
    const char = text[i];
    
    // 1. Check for human hesitations before a complex word (>8 characters)
    const isStartOfWord = i === 0 || text[i-1] === ' ' || text[i-1] === '\n';
    if (isStartOfWord && /[a-zA-Z0-9]/.test(char)) {
      let wordLen = 0;
      let checkIdx = i;
      while (checkIdx < text.length && /[a-zA-Z0-9]/.test(text[checkIdx])) {
        wordLen++;
        checkIdx++;
      }
      if (wordLen > 8 && Math.random() < 0.35) {
        // Human hesitates for 400-1200ms deciding word spelling
        actions.push({
          type: 'pause',
          delay: Math.random() * (1200 - 400) + 400
        });
      }
    }

    // 2. Bubble up occasionally into Flow burst speed (5% likelihood)
    if (burstRemaining === 0 && Math.random() < 0.05) {
      burstRemaining = Math.floor(Math.random() * 3) + 3; // 3 to 5 rapid clicks
    }

    // Compute active typing delay
    let keystrokeDelay = getDelay(baseDelay, 0.3);
    if (burstRemaining > 0) {
      keystrokeDelay = baseDelay * 0.15; // flow state bursts character actions close to zero
      burstRemaining--;
    }

    // 3. Typo slurring logic
    const shouldTypo = typosEnabled && char !== ' ' && char !== '\n' && Math.random() < typoRate;
    
    if (shouldTypo) {
      const wrongChar = getAdjacentChar(char);
      const isDouble = Math.random() < 0.20; // 20% chances of double-pressing the wrong key
      const wrongString = isDouble ? wrongChar + wrongChar : wrongChar;
      
      // Add actions to write typo input
      for (const wc of wrongString) {
        actions.push({
          type: 'type',
          char: wc,
          delay: getDelay(baseDelay, 0.25),
          isTypo: true
        });
      }
      
      // Simulate typing another 1-3 correct characters before eyes detect mistake
      const extraCount = Math.min(Math.floor(Math.random() * 3) + 1, text.length - i - 1);
      const extraChars: string[] = [];
      for (let k = 0; k < extraCount; k++) {
        extraChars.push(text[i + 1 + k]);
      }
      
      // Queue simulated extra correct keys
      for (const ec of extraChars) {
        actions.push({
          type: 'type',
          char: ec,
          delay: getDelay(baseDelay, 0.25)
        });
      }
      
      // Compute correct snappy backspace delays (80% of forward speed)
      const backspaceDelay = baseDelay * 0.75;
      const deleteCount = extraCount + wrongString.length;
      
      for (let j = 0; j < deleteCount; j++) {
        actions.push({
          type: 'backspace',
          delay: deleteCount - j === 1 ? backspaceDelay * 1.4 : backspaceDelay, // slightly longer pause after deleting is done before rebuilding
          isCorrection: true
        });
      }
      
      // Short cognitive delay after recovering from typing slip
      actions.push({
        type: 'pause',
        delay: baseDelay * 1.2
      });
      
      // Do not increment pointer `i`, correct output gets outputted in next tick cycle!
    } else {
      // 4. Standard typographic character actions
      let delayAfter = 0;
      
      // Natural pausing logic around punctuation structures
      if (char === '.' || char === '!' || char === '?') {
        delayAfter = Math.random() * (500 - 200) + 200; // 200-500ms
      } else if (char === ',' || char === ';' || char === ':') {
        delayAfter = Math.random() * (250 - 100) + 100; // 100-250ms
      } else if (char === '\n') {
        delayAfter = Math.random() * (700 - 300) + 300; // 300-700ms
      }
      
      actions.push({
        type: 'type',
        char: char,
        delay: delayAfter > 0 ? delayAfter : keystrokeDelay
      });
      
      i++;
    }
  }
  
  return actions;
}

/**
 * Guess the language family of a pasted body to trigger syntax colorization.
 */
export function detectLanguage(text: string): 'js' | 'python' | 'html' | 'text' {
  if (!text) return 'text';
  if (/<[a-z/][\s\S]*?>/i.test(text) || /<!doctype/i.test(text) || /<\s*[a-zA-Z0-9_-]+(\s+[^>]+)?>/i.test(text)) {
    return 'html';
  }
  if (/def\s+[a-zA-Z_]\w*\(|import\s+[a-zA-Z_]\w*(?:\s+as\s+\w+)?|print\s*\(|#\s+\w+/m.test(text)) {
    return 'python';
  }
  if (/\b(?:const|let|var|function|import\s+.*from|class|require|module\.exports|export\s+default)\b|=>|console\.log/m.test(text)) {
    return 'js';
  }
  return 'text';
}

/**
 * Tokenize simple chunks of source files to support fluid, beautiful highlighting inside browsers.
 */
export function highlightCode(text: string, detectedLang: 'js' | 'python' | 'html' | 'text'): React.ReactNode[] {
  if (detectedLang === 'text') {
    return [text];
  }

  let regex: RegExp;
  if (detectedLang === 'python') {
    // 1: comments, 2: strings, 3: keywords, 4: numbers
    regex = /(#[^\n]*)|('(?:\\.|[^'])*'|"(?:\\.|[^"])*")|(\b(?:def|class|return|import|from|as|if|elif|else|for|while|break|continue|and|or|not|in|is|lambda|None|True|False|try|except|finally|raise|with|pass|print)\b)|(\b\d+(?:\.\d+)?\b)/g;
  } else if (detectedLang === 'js') {
    // 1: comments, 2: strings, 3: keywords, 4: numbers
    regex = /(\/\/.*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'])*'|"(?:\\.|[^"])*"|`(?:\\.|[^`])*`)|(\b(?:const|let|var|function|return|import|export|from|default|class|extends|if|else|for|while|do|switch|case|break|continue|new|this|typeof|instanceof|try|catch|finally|throw|async|await|yield|null|undefined|true|false)\b)|(\b\d+(?:\.\d+)?\b)/g;
  } else {
    // html & tags
    regex = /(<!--[\s\S]*?-->)|('(?:\\.|[^'])*'|"(?:\\.|[^"])*")|(\b(?:div|span|p|a|h1|h2|h3|h4|html|body|head|meta|script|style|class|id|href|src|type|value|onClick|onChange)\b)|(\b\d+(?:\.\d+)?\b)/g;
  }

  const parts = text.split(regex);
  const elements: React.ReactNode[] = [];
  
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;

    const groupIndex = i % 5;
    if (groupIndex === 1) { // comment
      elements.push(<span key={i} className="text-zinc-500/80 font-mono transition-opacity">{part}</span>);
    } else if (groupIndex === 2) { // string string-colors
      elements.push(<span key={i} className="text-emerald-300 font-mono italic">{part}</span>);
    } else if (groupIndex === 3) { // keywords with rich styles
      elements.push(<span key={i} className="text-purple-400 font-mono font-medium">{part}</span>);
    } else if (groupIndex === 4) { // numeric characters
      elements.push(<span key={i} className="text-orange-400 font-mono">{part}</span>);
    } else { // general layout parts
      elements.push(<span key={i} className="text-zinc-200 font-mono">{part}</span>);
    }
  }

  return elements;
}
