<template>
  <div>
    <TransposeControl v-if="song.chords.length" :song-id="song.id" class="chord-transpose" />
    <div class="chord-list">
      <template v-for="chord in chords" :key="chord.name">
        <i
          v-if="chord.diagram" :class="'rondo-icon-chord-' + chord.diagram.replace('+','plus')"
          role="button" :aria-label="'Akkord ' + chord.name + ' abspielen'" @click="playChord(chord.diagram)"
        ></i>
        <span v-else class="chord-without-diagram"><span><b>{{ chord.name }}</b>Kein Griffbild</span></span>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import ISong from '@/interfaces/ISong';
import ChordService from '@/services/chord.service';
import TransposeService, { transposeChords } from '@/services/transpose.service';
import TransposeControl from '@/views/TransposeControl.vue';

export default defineComponent({
  name: 'SongChords',
  components: { TransposeControl },
  props: {
    song: { type: Object as PropType<ISong>, required: true },
  },
  computed: {
    chords(): { name: string; diagram?: string }[] {
      return transposeChords(this.song.chords, TransposeService.get(this.song.id))
        .map((name) => ({ name, diagram: ChordService.find(name) }));
    },
  },
  methods: {
    playChord(chord: string) {
      ChordService.play(chord);
    },
  },
});
</script>
