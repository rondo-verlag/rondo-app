import { onMounted, onUnmounted, ref } from 'vue';
import { ScreenOrientation } from '@capacitor/screen-orientation';

/** Current orientation of the screen. `onChange` is called once at the start and after every rotation. */
export function useOrientation(onChange?: () => void) {
  const orientation = ref<'portrait' | 'landscape'>('portrait');

  const update = (type: string) => {
    orientation.value = type.startsWith('landscape') ? 'landscape' : 'portrait';
    onChange?.();
  };

  const listener = ScreenOrientation.addListener('screenOrientationChange', ({ type }) => update(type));
  onMounted(async () => update((await ScreenOrientation.orientation()).type));
  onUnmounted(async () => (await listener).remove());

  return orientation;
}
