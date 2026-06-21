/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Custom high-definition Canvas drawer for GHOSTTYPE recording exports.
// Handles wrapping monospace lines, syntax coloring token-by-token, and iOS styling.

interface CanvasColors {
  background: string;
  cardBg: string;
  cardBorder: string;
  defaultText: string;
  keyword: string;
  string: string;
  comment: string;
  number: string;
  cursor: string;
  lineNumbers: string;
}

const COLORS: CanvasColors = {
  background: '#040209', // Deep dark violet
  cardBg: 'rgba(255, 255, 255, 0.04)',
  cardBorder: 'rgba(255, 255, 255, 0.10)',
  defaultText: '#e4e4e7', // zinc-200
  keyword: '#c084fc', // light purple-400
  string: '#86efac', // green-300
  comment: 'rgba(255, 255, 255, 0.35)', // half-transparent white
  number: '#fb923c', // orange-400
  cursor: '#a855f7', // violet-500
  lineNumbers: '#52525b', // zinc-600
};

export function drawGhosttypeFrame(
  canvas: HTMLCanvasElement,
  typedText: string,
  liveWPM: number,
  percentage: number,
  lang: 'js' | 'python' | 'html' | 'text',
  clockString: string
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;

  // 1. Draw solid dark slate container background
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, w, h);

  // 2. Draw glowing aesthetic background radial orbs
  // Orb 1: Indigo top-left drift
  const orb1Glow = ctx.createRadialGradient(250, 200, 20, 250, 200, 310);
  orb1Glow.addColorStop(0, 'rgba(99, 102, 241, 0.16)');
  orb1Glow.addColorStop(1, 'rgba(99, 102, 241, 0)');
  ctx.fillStyle = orb1Glow;
  ctx.beginPath();
  ctx.arc(250, 200, 310, 0, Math.PI * 2);
  ctx.fill();

  // Orb 2: Purple center-right drift
  const orb2Glow = ctx.createRadialGradient(950, 400, 10, 950, 400, 260);
  orb2Glow.addColorStop(0, 'rgba(168, 85, 247, 0.11)');
  orb2Glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = orb2Glow;
  ctx.beginPath();
  ctx.arc(950, 400, 260, 0, Math.PI * 2);
  ctx.fill();

  // Orb 3: Blue bottom center
  const orb3Glow = ctx.createRadialGradient(600, 600, 30, 600, 600, 240);
  orb3Glow.addColorStop(0, 'rgba(59, 130, 246, 0.08)');
  orb3Glow.addColorStop(1, 'rgba(59, 130, 246, 0)');
  ctx.fillStyle = orb3Glow;
  ctx.beginPath();
  ctx.arc(600, 600, 240, 0, Math.PI * 2);
  ctx.fill();

  // 3. Draw Header text & Watermark details
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "JetBrains Mono", monospace';
  ctx.fillText('👻 GHOSTTYPE', 80, 50);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.40)';
  ctx.font = '14px "Inter", sans-serif';
  ctx.fillText('Developed By Ritam with love', 260, 48);

  // Draw clock pill
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  // Round rect path for pill
  const pillW = 200;
  const pillH = 32;
  const pillX = w - 80 - pillW;
  const pillY = 26;
  ctx.beginPath();
  ctx.roundRect?.(pillX, pillY, pillW, pillH, 16);
  ctx.fill();

  ctx.fillStyle = '#e4e4e7';
  ctx.font = '13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(clockString, pillX + pillW / 2, pillY + 20);
  ctx.textAlign = 'left'; // Restore formatting defaults

  // 4. Draw Canvas Glass Editor Window
  const cardX = 80;
  const cardY = 90;
  const cardW = w - 160;
  const cardH = 480;

  // Canvas card glass background
  ctx.fillStyle = 'rgba(15, 12, 28, 0.45)';
  ctx.beginPath();
  ctx.roundRect?.(cardX, cardY, cardW, cardH, 20);
  ctx.fill();

  // Stroke glass outline
  ctx.strokeStyle = cardBorderColorGradient(ctx, cardX, cardY, cardW, cardH);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 5. Draw wrapped line arrays inside editor space
  const charW = 10.8; // Average display space bounding box
  const lineH = 26;
  const charsPerLine = Math.floor((cardW - 120) / charW);
  
  // Segment text into original blocks
  const rawParagraphs = typedText.split('\n');
  const wrappedLines: { text: string; origLineIdx: number; isContIdx: boolean }[] = [];

  rawParagraphs.forEach((para, paraIdx) => {
    if (para.length === 0) {
      wrappedLines.push({ text: '', origLineIdx: paraIdx + 1, isContIdx: false });
      return;
    }
    let idx = 0;
    let subIdx = 0;
    while (idx < para.length) {
      wrappedLines.push({
        text: para.slice(idx, idx + charsPerLine),
        origLineIdx: paraIdx + 1,
        isContIdx: subIdx > 0
      });
      idx += charsPerLine;
      subIdx++;
    }
  });

  const scrollLimit = 16; // Scroll boundary viewport height
  let startIndex = 0;
  if (wrappedLines.length > scrollLimit) {
    startIndex = wrappedLines.length - scrollLimit;
  }

  // Render Line Numbers & Strings line-by-line
  ctx.font = '16px "JetBrains Mono", monospace';
  const startY = cardY + 36;
  const textXStart = cardX + 70;

  wrappedLines.slice(startIndex, startIndex + scrollLimit).forEach((lineObj, lineIdx) => {
    const currentY = startY + lineIdx * lineH;

    // Draw line number gutters
    if (!lineObj.isContIdx) {
      ctx.fillStyle = COLORS.lineNumbers;
      ctx.font = '14px "JetBrains Mono", monospace';
      ctx.fillText(String(lineObj.origLineIdx).padStart(2, '0'), cardX + 24, currentY);
    }

    // Draw syntax colored inline chunks
    ctx.font = '16px "JetBrains Mono", monospace';
    const tokens = tokenize(lineObj.text, lang);
    let currentX = textXStart;

    tokens.forEach((tk) => {
      ctx.fillStyle = tk.color;
      ctx.fillText(tk.text, currentX, currentY);
      currentX += tk.text.length * charW;
    });

    // Draw iOS Glowing cursor if this represents the active typewriter bottom line
    const isLastLineOfText = startIndex + lineIdx === wrappedLines.length - 1;
    if (isLastLineOfText) {
      const cursorX = currentX;
      ctx.fillStyle = COLORS.cursor;
      ctx.shadowColor = COLORS.cursor;
      ctx.shadowBlur = 6;
      ctx.fillRect(cursorX, currentY - 14, 2.5, 17);
      
      // reset glows
      ctx.shadowBlur = 0;
    }
  });

  // 6. Draw floating status bar inside container footer
  const statusY = cardY + cardH + 40;
  
  // Progress track background line
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.beginPath();
  ctx.roundRect?.(cardX, statusY, cardW, 8, 4);
  ctx.fill();

  // Glowing completed progress bar indicator
  const progressFillW = cardW * (percentage / 100);
  if (progressFillW > 4) {
    const fillGlow = ctx.createLinearGradient(cardX, statusY, cardX + progressFillW, statusY);
    fillGlow.addColorStop(0, '#6366f1');
    fillGlow.addColorStop(1, '#a855f7');
    ctx.fillStyle = fillGlow;
    ctx.beginPath();
    ctx.roundRect?.(cardX, statusY, progressFillW, 8, 4);
    ctx.fill();
  }

  // Draw status metrics notes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.40)';
  ctx.font = '13px "Inter", sans-serif';
  ctx.fillText('REPLAY PROGRESS', cardX, statusY - 10);
  
  ctx.fillStyle = '#e4e4e7';
  ctx.font = 'bold 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(percentage)}%Completed • ${liveWPM}WPM Live`, cardX + cardW, statusY - 10);
  ctx.textAlign = 'left';
}

function cardBorderColorGradient(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): CanvasGradient {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
  return grad;
}

interface CanvasToken {
  text: string;
  color: string;
}

// Tokenizes lines in canvas mode to match HTML syntax highlight classes precisely
function tokenize(text: string, lang: 'js' | 'python' | 'html' | 'text'): CanvasToken[] {
  if (lang === 'text' || !text) {
    return [{ text, color: COLORS.defaultText }];
  }

  let regex: RegExp;
  if (lang === 'python') {
    regex = /(#[^\n]*)|('(?:\\.|[^'])*'|"(?:\\.|[^"])*")|(\b(?:def|class|return|import|from|as|if|elif|else|for|while|break|continue|and|or|not|in|is|lambda|None|True|False|try|except|finally|raise|with|pass|print)\b)|(\b\d+(?:\.\d+)?\b)/g;
  } else if (lang === 'js') {
    regex = /(\/\/.*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'])*'|"(?:\\.|[^"])*"|`(?:\\.|[^`])*`)|(\b(?:const|let|var|function|return|import|export|from|default|class|extends|if|else|for|while|do|switch|case|break|continue|new|this|typeof|instanceof|try|catch|finally|throw|async|await|yield|null|undefined|true|false)\b)|(\b\d+(?:\.\d+)?\b)/g;
  } else {
    regex = /(<!--[\s\S]*?-->)|('(?:\\.|[^'])*'|"(?:\\.|[^"])*")|(\b(?:div|span|p|a|h1|h2|h3|h4|html|body|head|meta|script|style|class|id|href|src|type|value|onClick|onChange)\b)|(\b\d+(?:\.\d+)?\b)/g;
  }

  const parts = text.split(regex);
  const tokens: CanvasToken[] = [];

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;

    const groupIndex = i % 5;
    let color = COLORS.defaultText;
    if (groupIndex === 1) {
      color = COLORS.comment;
    } else if (groupIndex === 2) {
      color = COLORS.string;
    } else if (groupIndex === 3) {
      color = COLORS.keyword;
    } else if (groupIndex === 4) {
      color = COLORS.number;
    }

    tokens.push({ text: part, color });
  }

  return tokens;
}
