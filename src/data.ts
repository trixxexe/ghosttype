/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SpeedProfile, SpeedSetting } from './types';

// Near keys map representing QWERTY proximity for a realistic typographical mistake engine
export const QWERTY_NEIGHBORS: Record<string, string> = {
  'a': 'qwsz',
  'b': 'vghn',
  'c': 'xdfv',
  'd': 'ersfxc',
  'e': 'wsdr',
  'f': 'rtgvdc',
  'g': 'tyhbvf',
  'h': 'yujnbg',
  'i': 'ujko',
  'j': 'uikmnh',
  'k': 'ijlm',
  'l': 'okp',
  'm': 'njk',
  'n': 'bhjm',
  'o': 'iklp',
  'p': 'ol',
  'q': 'wa',
  'r': 'edft',
  's': 'wedxza',
  't': 'rfgy',
  'u': 'yhji',
  'v': 'cfgb',
  'w': 'qase',
  'x': 'zsdc',
  'y': 'tghu',
  'z': 'asx',
  // common programming symbols neighbors
  ';': 'lp[',
  '[': 'p-p]',
  ']': '[\'\\',
  '-': '0p[=',
  '=': '-][',
};

export const SPEED_SETTINGS: Record<SpeedProfile, SpeedSetting> = {
  beginner: { name: 'Beginner', wpm: 25, label: '🐢 25 WPM' },
  developer: { name: 'Developer', wpm: 65, label: '👨‍💻 65 WPM' },
  god: { name: '10x God', wpm: 120, label: '⚡ 120 WPM' },
  caffeinated: { name: 'Caffeinated', wpm: 180, label: '☕ 180 WPM' },
  custom: { name: 'Custom', wpm: 75, label: '⚙️ Custom WPM' }
};

export interface ReplayPreset {
  id: string;
  title: string;
  lang: 'python' | 'js' | 'html' | 'text';
  text: string;
}

export const REPLAY_PRESETS: ReplayPreset[] = [
  {
    id: 'python_hello',
    title: '🐍 Python Hello World',
    lang: 'python',
    text: `# A simple greeting in Python
def greet(name: str) -> None:
    message = f"Hello, {name}!"
    print(message)
    print("Welcome to GhostType, custom-built by Ritam.")

greet("Developer")`
  },
  {
    id: 'git_commit',
    title: '📝 Git Commit Msg',
    lang: 'text',
    text: `feat(editor): implement realistic typing engine

- Added standard QWERTY adjacency keyboard typo map
- Configured custom micro-hesitations & burst velocity
- Embedded live average WPM calculation & line tracking
- Styled glassmorphism controls panel with iOS 18 vibe

Co-authored-by: Ritam <ritam@ghosttype.dev>`
  },
  {
    id: 'readme_intro',
    title: '📖 README Intro Markup',
    lang: 'text',
    text: `## 👻 GHOSTTYPE

GhostType is a production-grade replay engine designed to simulate realistic human touch on the keyboard. It includes adaptive keystroke noise, smart keyboard-proximity error generation, and immediate, fast corrections as you showcase code block demos.`
  }
];
