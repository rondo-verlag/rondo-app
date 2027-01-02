<template>
  <ion-segment mode="ios" :value="selected" @ionChange="$emit('select', $event.detail.value)" :aria-label="label">
    <ion-segment-button v-for="instrument in instruments" :key="instrument" :value="instrument">{{ names[instrument] }}</ion-segment-button>
  </ion-segment>
</template>

<script lang="ts">
import { IonSegment, IonSegmentButton } from '@ionic/vue';
import { defineComponent, PropType } from 'vue';
import { INSTRUMENT_NAMES, SongInstrument } from '@/services/instrument.service';

export default defineComponent({
  name: 'InstrumentSwitch',
  components: { IonSegment, IonSegmentButton },
  props: {
    instruments: { type: Array as PropType<SongInstrument[]>, required: true },
    selected: { type: String as PropType<SongInstrument>, required: true },
    label: { type: String, required: true },
  },
  emits: ['select'],
  data() {
    return { names: INSTRUMENT_NAMES };
  },
});
</script>

<style scoped lang="scss">
ion-segment {
  --background: var(--rondo-card-bg);
  border: 1px solid var(--rondo-card-border);
  border-radius: var(--rondo-radius-card);
}

ion-segment-button {
  --color: var(--rondo-text);
  --color-checked: var(--rondo-accent-text);
  --indicator-color: var(--rondo-segment-bg);
  --border-radius: 9px;
  --padding-start: 4px;
  --padding-end: 4px;
  min-width: 0;
  min-height: 40px;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0;
}
</style>
