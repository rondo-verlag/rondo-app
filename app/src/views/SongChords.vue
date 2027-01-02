<template>
  <div v-if="instrument === 'guitar'" class="chord-list">
    <i
      v-for="chord in chords" :key="chord" :class="'rondo-icon-chord-' + chord.replace('+','plus')"
      role="button" :aria-label="'Akkord ' + chord + ' abspielen'" @click="playChord(chord)"
    ></i>
  </div>
  <div v-else class="chord-grid" :class="'chord-grid--' + instrument">
    <div v-for="{ chord, notes, frets } in diagrams" :key="chord" role="button" :aria-label="'Akkord ' + chord + ' abspielen'" @click="playChord(chord)">
      <b>{{ chord }}</b>
      <PianoChord v-if="instrument === 'piano' && notes" :notes="notes" />
      <UkuleleChord v-else-if="instrument === 'ukulele' && frets" :frets="frets" />
      <small v-else>Kein Griffbild</small>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { getPianoNotes, getUkuleleFrets } from '@/services/chord-notes';
import ChordService from '@/services/chord.service';
import InstrumentService, { Instrument } from '@/services/instrument.service';
import PianoChord from '@/views/PianoChord.vue';
import UkuleleChord from '@/views/UkuleleChord.vue';

export default defineComponent({
  name: 'SongChords',
  components: { PianoChord, UkuleleChord },
  props: {
    chords: { type: Array as PropType<string[]>, required: true },
  },
  computed: {
    instrument(): Instrument {
      return InstrumentService.state.chords;
    },
    diagrams(): { chord: string; notes: number[] | null; frets: number[] | null }[] {
      return this.chords.map((chord) => ({ chord, notes: getPianoNotes(chord), frets: getUkuleleFrets(chord) }));
    },
  },
  created() {
    ChordService.prepare(this.instrument);
  },
  methods: {
    playChord(chord: string) {
      ChordService.play(chord, this.instrument);
    },
  },
});
</script>

<style scoped lang="scss">
.chord-grid {
  display: grid;
  gap: 24px 16px;
  padding: 24px 16px;
  text-align: center;

  b {
    display: block;
    margin-bottom: 8px;
    font-size: 20px;
  }

  small {
    color: var(--rondo-text-muted);
  }
}

.chord-grid--piano {
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
}

.chord-grid--ukulele {
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
}

svg {
  width: 100%;
  max-width: 220px;

  // The parts of the diagrams are in the components of the instruments
  :deep(line) {
    stroke: var(--rondo-text);
    stroke-width: 1.5;
  }

  :deep(.chord-nut) {
    stroke-width: 5;
  }

  :deep(text) {
    font-size: 13px;
    text-anchor: middle;
    fill: var(--rondo-text);
  }

  :deep(.chord-finger) {
    fill: var(--rondo-text);
  }

  :deep(.chord-white-key) {
    fill: white;
    stroke: #555;
    stroke-width: 0.8;
  }

  :deep(.chord-black-key) {
    fill: black;
    stroke: #555;
    stroke-width: 0.5;
  }

  :deep(.chord-key--pressed) {
    fill: var(--rondo-accent);
  }
}
</style>
