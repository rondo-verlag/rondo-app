<template>
  <div class="chord-list">
    <i
      v-for="chord in chords" :key="chord" :class="'rondo-icon-chord-' + chord.replace('+','plus')"
      role="button" :aria-label="'Akkord ' + chord + ' abspielen'" @click="playChord(chord)"
    ></i>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import ChordService from '@/services/chord.service';

export default defineComponent({
  name: 'SongChords',
  props: {
    chords: { type: Array as PropType<string[]>, required: true },
  },
  methods: {
    playChord(chord: string) {
      ChordService.play(chord);
    },
  },
});
</script>
