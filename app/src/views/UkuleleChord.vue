<template>
  <svg viewBox="0 0 100 130" aria-hidden="true">
    <text v-for="(name, string) in ['G', 'C', 'E', 'A']" :key="name" :x="x(string)" y="12" class="chord-string">{{ name }}</text>
    <line v-for="line in rows + 1" :key="'fret' + line" :x1="x(0)" :x2="x(3)" :y1="y(line - 1)" :y2="y(line - 1)" :class="{ 'chord-nut': line === 1 && firstFret === 1 }" />
    <line v-for="string in 4" :key="'string' + string" :x1="x(string - 1)" :x2="x(string - 1)" :y1="y(0)" :y2="y(rows)" />
    <text v-if="firstFret > 1" x="10" :y="y(0.5) + 5" class="chord-fret">{{ firstFret }}</text>
    <template v-for="(fret, string) in frets" :key="string">
      <circle v-if="fret > 0" :cx="x(string)" :cy="y(fret - firstFret + 0.5)" r="8" class="chord-finger" />
    </template>
  </svg>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';

const ROWS = 4;

/** Finger positions, the strings from left to right */
export default defineComponent({
  name: 'UkuleleChord',
  props: {
    frets: { type: Array as PropType<number[]>, required: true },
  },
  data() {
    return { rows: ROWS };
  },
  computed: {
    firstFret(): number {
      return Math.max(...this.frets) <= ROWS ? 1 : Math.min(...this.frets.filter((fret) => fret > 0));
    },
  },
  methods: {
    x: (string: number) => 23 + string * 20,
    y: (fret: number) => 20 + fret * 26,
  },
});
</script>
