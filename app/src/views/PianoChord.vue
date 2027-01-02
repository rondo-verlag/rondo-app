<template>
  <svg :viewBox="`-1 -1 ${whiteKeys.length * 10 + 2} 42`" aria-hidden="true">
    <rect
      v-for="(key, index) in whiteKeys" :key="key" :x="index * 10" y="0" width="10" height="40"
      class="chord-white-key" :class="{ 'chord-key--pressed': notes.includes(key) }"
    />
    <rect
      v-for="key in blackKeys" :key="key.note" :x="key.x" y="0" width="6" height="25"
      class="chord-black-key" :class="{ 'chord-key--pressed': notes.includes(key.note) }"
    />
  </svg>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';

const MIN_WHITE_KEYS = 10;
const isBlack = (note: number) => [1, 3, 6, 8, 10].includes(note % 12);

/** Keyboard with the notes of a chord */
export default defineComponent({
  name: 'PianoChord',
  props: {
    notes: { type: Array as PropType<number[]>, required: true },
  },
  computed: {
    whiteKeys(): number[] {
      // Starts with a C or F, where the pattern of the black keys is easy to recognize
      let note = Math.min(...this.notes);
      while (![0, 5].includes(note % 12)) note--;
      const keys: number[] = [];
      while (keys.length < MIN_WHITE_KEYS || note <= Math.max(...this.notes)) {
        if (!isBlack(note)) keys.push(note);
        note++;
      }
      return keys;
    },
    blackKeys(): { note: number; x: number }[] {
      return this.whiteKeys.slice(0, -1)
        .map((note, index) => ({ note: note + 1, x: index * 10 + 7 }))
        .filter(({ note }) => isBlack(note));
    },
  },
});
</script>
