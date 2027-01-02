<template>
  <div class="transpose" role="group" aria-label="Akkorde transponieren">
    <span class="transpose__label">Transponieren</span>
    <button type="button" aria-label="Halbton tiefer" :disabled="semitones <= -max" @click="move(-1)">−</button>
    <span class="transpose__value" aria-live="polite">{{ semitones > 0 ? '+' : '' }}{{ semitones }}</span>
    <button type="button" aria-label="Halbton höher" :disabled="semitones >= max" @click="move(1)">+</button>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import TransposeService, { MAX_TRANSPOSITION } from '@/services/transpose.service';

export default defineComponent({
  name: 'TransposeControl',
  props: {
    songId: { type: Number, required: true },
  },
  data() {
    return { max: MAX_TRANSPOSITION };
  },
  computed: {
    semitones(): number {
      return TransposeService.get(this.songId);
    },
  },
  methods: {
    move(step: number) {
      TransposeService.set(this.songId, this.semitones + step);
    },
  },
});
</script>

<style scoped lang="scss">
.transpose {
  display: flex;
  align-items: center;
  padding: 4px 4px 4px 16px;
  font-size: 16px;
  color: var(--rondo-text);
  background: var(--rondo-card-bg);
  border: 1px solid var(--rondo-card-border);
  border-radius: var(--rondo-radius-card);
}

.transpose__label {
  flex: 1;
}

.transpose__value {
  min-width: 32px;
  text-align: center;
  font-weight: 600;
}

button {
  width: 44px;
  height: 44px;
  font-size: 24px;
  color: var(--rondo-accent-text);
  background: none;

  &:disabled {
    color: var(--rondo-text-disabled);
  }
}
</style>
