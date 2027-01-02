import { isPlatform } from '@ionic/vue';
import { StatusBar } from '@capacitor/status-bar';

/** Hides header, footer and (on iOS) the status bar while a song is read */
class FullscreenService {
  public enter() {
    document.body.classList.add('rondo-fullscreen');
    if (isPlatform('ios')) {
      // only for ios, there is a bug in android
      StatusBar.hide();
    }
  }

  public exit() {
    document.body.classList.remove('rondo-fullscreen');
    if (isPlatform('ios')) {
      // only for ios, there is a bug in android
      StatusBar.show();
    }
  }
}

export default new FullscreenService();
