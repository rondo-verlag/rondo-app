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
        <h1>Akkorde</h1>
        <p :class="missingCount ? 'debug-missing' : 'debug-ok'">
          {{ missingCount ? `${missingCount} von ${chords.length} Akkorden ohne Ton` : `Alle ${chords.length} Akkorde haben einen Ton` }}
        </p>
        <p>Antippen spielt den Akkord ab.</p>

        <div
          v-for="chord in chords" :key="chord.name" class="debug-chord" :class="{ 'debug-chord--playing': playing === chord.name }"
          role="button" :aria-label="'Akkord ' + chord.name + ' abspielen'" @click="play(chord.name)"
        >
          <i :class="'rondo-icon-chord-' + chord.name.replace('+', 'plus')"></i>
          <div>
            <b>{{ chord.name }}</b>
            <span v-if="failed.includes(chord.name)" class="debug-missing"> ✗ Abspielen fehlgeschlagen</span>
            <span v-else-if="!chord.hasFile" class="debug-missing"> ✗ {{ chord.name }}.mp3 fehlt</span>
            <span v-else class="debug-ok"> ✓</span>
            <div class="debug-songs">{{ songText(chord) }}</div>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script lang="ts">
import { IonButton, IonButtons, IonContent, IonHeader, IonPage, IonToolbar } from '@ionic/vue';
import { defineComponent } from 'vue';
import songdata from '@/services/songdata';

interface ChordInfo {
  name: string;
  hasFile: boolean;
  songs: string[];
}

const CHORD_FILE = /^mp3-chords\/(.+)\.mp3$/;

function readChords(): ChordInfo[] {
  const chords = new Map<string, ChordInfo>();
  __SONGDATA_FILES__.forEach((file) => {
    const name = CHORD_FILE.exec(file)?.[1];
    if (name) {
      chords.set(name, { name, hasFile: true, songs: [] });
    }
  });
  songdata.list.forEach((song) => song.chords.forEach((name) => {
    const chord = chords.get(name) ?? { name, hasFile: false, songs: [] };
    chord.songs.push(song.title);
    chords.set(name, chord);
  }));
  // Missing sounds first, then by name
  return [...chords.values()].sort((a, b) => Number(a.hasFile) - Number(b.hasFile) || a.name.localeCompare(b.name));
}

export default defineComponent({
  name: 'DebugChords',
  components: { IonButton, IonButtons, IonContent, IonHeader, IonPage, IonToolbar },
  data() {
    return {
      chords: readChords(),
      failed: [] as string[],
      playing: '',
      audio: null as HTMLAudioElement | null,
    };
  },
  computed: {
    missingCount(): number {
      return this.chords.filter((chord) => !chord.hasFile).length;
    },
  },
  ionViewWillLeave() {
    this.stop();
  },
  methods: {
    songText(chord: ChordInfo): string {
      const count = chord.songs.length;
      if (!count) {
        return 'In keinem Lied verwendet';
      }
      return chord.songs.slice(0, 3).join(', ') + (count > 3 ? ` und ${count - 3} weitere` : '');
    },
    play(name: string) {
      this.stop();
      this.failed = this.failed.filter((entry) => entry !== name);
      this.playing = name;
      // Same path as in ChordService
      this.audio = new Audio('assets/songdata/mp3-chords/' + name + '.mp3');
      this.audio.onended = () => this.stop();
      this.audio.onerror = () => {
        this.failed.push(name);
        this.stop();
      };
      // Rejects when the next chord is tapped, real errors arrive in onerror
      this.audio.play().catch(() => {});
    },
    stop() {
      if (this.audio) {
        this.audio.onended = null;
        this.audio.onerror = null;
        this.audio.pause();
      }
      this.playing = '';
    },
  },
});
</script>

<style scoped lang="scss">
.debug-chord {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px;
  border-top: 1px solid var(--rondo-divider);

  i {
    flex: none;
    width: 90px;
    font-size: 90px;
    text-align: center;
  }
}

.debug-chord--playing {
  outline: 2px solid var(--rondo-accent);
}

.debug-songs {
  font-size: 13px;
}

.debug-ok {
  color: var(--rondo-success);
}

.debug-missing {
  color: var(--rondo-error);
}
</style>
