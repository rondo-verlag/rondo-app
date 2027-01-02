import { onMounted, onUnmounted, ref } from 'vue';
import { KeepAwake } from '@capacitor-community/keep-awake';
import AppState from '@/AppState';
import FullscreenService from '@/services/fullscreen.service';

// The end of the song is reached when the position stays the same for this long
const STUCK_MS = 500;
const ARROW_KEY_STEP = 120;

/** Scrolls the visible song text, automatically or with the arrow keys */
export function useSongScroll(isTextVisible: () => boolean) {
  const isScrolling = ref(false);
  let element: Element | null = null;
  let animationFrame: number | null = null;

  const findElement = () => document.querySelector('.swiper-slide-active .scrollable');

  const getPixelsPerSecond = () => {
    // Historically autoscroll moved 1px every 40ms (chords shown) or every
    // 80ms (chords hidden). AppState.scrollSpeed is a 1-10 dial: speed 1 is
    // this baseline, scaling linearly up to 10x at speed 10.
    const baseIntervalMs = document.body.classList.contains('rondo-show-chords') ? 40 : 80;
    return (1000 / baseIntervalMs) * AppState.scrollSpeed;
  };

  const startAutoScroll = async () => {
    if (!isTextVisible()) {
      return;
    }
    await KeepAwake.keepAwake();
    FullscreenService.enter();
    isScrolling.value = true;
    element = findElement();

    let remainder = 0;
    let lastTime: number | null = null;
    let lastPosition = element?.scrollTop ?? 0;
    let stuckSince: number | null = null;

    // Driven by requestAnimationFrame (synced to the display's own refresh
    // rate) and by real elapsed time rather than a fixed setInterval tick,
    // so the scroll speed stays constant and smooth even if a frame is
    // delayed, instead of the jerky "stall, then jump" look a timer gives.
    const step = (timestamp: number) => {
      remainder += getPixelsPerSecond() * (timestamp - (lastTime ?? timestamp)) / 1000;
      lastTime = timestamp;

      const pixels = Math.floor(remainder);
      if (element && pixels > 0) {
        element.scrollTop += pixels;
      }
      remainder -= pixels;

      const position = element?.scrollTop ?? 0;
      if (position !== lastPosition) {
        lastPosition = position;
        stuckSince = null;
      } else if (stuckSince === null) {
        stuckSince = timestamp;
      } else if (timestamp - stuckSince > STUCK_MS) {
        stopAutoScroll();
        return;
      }

      animationFrame = requestAnimationFrame(step);
    };
    animationFrame = requestAnimationFrame(step);
  };

  const stopAutoScroll = () => {
    KeepAwake.allowSleep();
    isScrolling.value = false;
    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    FullscreenService.exit();
  };

  const onKeydown = (event: KeyboardEvent) => {
    if (!isTextVisible() || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }
    const scrollable = findElement();
    if (!scrollable) {
      return;
    }

    event.preventDefault();
    if (event.key === 'ArrowDown') {
      FullscreenService.enter();
      scrollable.scrollTop += ARROW_KEY_STEP;
    } else {
      FullscreenService.exit();
      scrollable.scrollTop -= ARROW_KEY_STEP;
    }
  };

  onMounted(() => window.addEventListener('keydown', onKeydown));
  onUnmounted(() => {
    window.removeEventListener('keydown', onKeydown);
    if (isScrolling.value) {
      stopAutoScroll();
    }
  });

  return { isScrolling, startAutoScroll, stopAutoScroll };
}
