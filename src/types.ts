/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type SpeedProfile = 'beginner' | 'developer' | 'god' | 'caffeinated' | 'custom';

export interface SpeedSetting {
  name: string;
  wpm: number;
  label: string;
}

export type KeystrokeActionType = 'type' | 'backspace' | 'pause';

export interface KeystrokeAction {
  type: KeystrokeActionType;
  char?: string;       // Character to append (for 'type')
  delay: number;       // Waiting delay after this action is performed (in ms)
  isTypo?: boolean;    // Flagged if keystroke represents a deliberate typo
  isCorrection?: boolean; // Flagged if keystroke is a correcting backspace
}

export interface ReplayStats {
  totalChars: number;
  totalKeystrokes: number;
  typosCount: number;
  WPM: number;
  timeElapsed: number; // in seconds
}

export interface ReplayConfig {
  text: string;
  profile: SpeedProfile;
  customWPM: number;
  typosEnabled: boolean;
  typoRate: number; // decimal representation, e.g. 0.04
  showLineNumbers: boolean;
}
