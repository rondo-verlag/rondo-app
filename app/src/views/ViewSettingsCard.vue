<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button @click="$router.back()" class="rondo-back-button" aria-label="Zurück">
            <i class="icon rondo-icon-arrow"></i>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true">
      <div class="container">
        <h1>Anzeigeeinstellungen</h1>

        <div class="section-title">Erscheinungsbild</div>
        <ion-segment mode="ios" :value="theme" @ionChange="setTheme($event.detail.value as Theme)" aria-label="Erscheinungsbild">
          <ion-segment-button value="system">System</ion-segment-button>
          <ion-segment-button value="light">Hell</ion-segment-button>
          <ion-segment-button value="dark">Dunkel</ion-segment-button>
        </ion-segment>
        <p class="hint">«System» übernimmt die Einstellung deines Geräts.</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script lang="ts">
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonToolbar,
} from '@ionic/vue';
import { defineComponent } from 'vue';
import ThemeService, { Theme } from '@/services/theme.service';

export default defineComponent({
  name: 'ViewSettingsCard',
  components: {
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonPage,
    IonSegment,
    IonSegmentButton,
    IonToolbar,
  },
  computed: {
    theme(): Theme {
      return ThemeService.state.theme;
    },
  },
  methods: {
    setTheme(theme: Theme) {
      ThemeService.setTheme(theme);
    },
  },
});
</script>

<style scoped lang="scss">
.container h1 {
  font-size: 24px;
  margin-top: 0;
  margin-bottom: 24px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: var(--rondo-text-muted);
  margin-bottom: 12px;
}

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
  min-height: 44px;
  font-size: 16px;
  font-weight: 600;
}

.hint {
  font-size: 12px;
  color: var(--rondo-text-muted);
  margin: 6px 4px 0;
}
</style>
