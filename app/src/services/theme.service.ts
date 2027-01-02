import { reactive } from 'vue';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { StatusBar, Style } from '@capacitor/status-bar';

const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = typeof THEMES[number];

const PREFERENCE_KEY = 'theme';
const DEFAULT_THEME: Theme = 'dark';

class ThemeService {
  public readonly state = reactive({ theme: DEFAULT_THEME });
  private readonly systemIsDark = window.matchMedia('(prefers-color-scheme: dark)');

  constructor() {
    this.systemIsDark.addEventListener('change', () => this.apply());
  }

  /** Call before the app is shown, so that it does not start in the wrong colors */
  public async init() {
    try {
      const { value } = await Preferences.get({ key: PREFERENCE_KEY });
      this.state.theme = THEMES.find((theme) => theme === value) ?? DEFAULT_THEME;
    } finally {
      this.apply();
    }
  }

  public setTheme(theme: Theme) {
    this.state.theme = theme;
    this.apply();
    Preferences.set({ key: PREFERENCE_KEY, value: theme });
  }

  private apply() {
    const { theme } = this.state;
    const dark = theme === 'dark' || (theme === 'system' && this.systemIsDark.matches);
    document.documentElement.classList.toggle('ion-palette-dark', dark);

    if (Capacitor.isNativePlatform()) {
      // Dark means light icons for a dark background
      const lightIcons = dark || this.hasBlackBars();
      SystemBars.setStyle({ style: lightIcons ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
      // This plugin sets its own style again when the device is rotated
      StatusBar.setStyle({ style: lightIcons ? Style.Dark : Style.Light });
    }
  }

  /** Before version 140 of the Android web view the app is not drawn behind the system bars, they stay black */
  private hasBlackBars(): boolean {
    const version = navigator.userAgent.match(/Chrome\/(\d+)/)?.[1];
    return Capacitor.getPlatform() === 'android' && Number(version) < 140;
  }
}

export default new ThemeService();
