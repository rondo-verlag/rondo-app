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
        <h1>Debugging</h1>
        <button class="debug-button" @click="$router.push('/debug/chords')">Akkorde testen</button>

        <h2>App</h2>
        <table>
          <tbody>
            <tr v-for="[label, value] in appData" :key="label"><td>{{ label }}</td><td>{{ value }}</td></tr>
          </tbody>
        </table>

        <h2>Lieder</h2>
        <table>
          <tbody>
            <tr v-for="[label, value] in songSummary" :key="label"><td>{{ label }}</td><td>{{ value }}</td></tr>
          </tbody>
        </table>

        <label class="debug-filter"><input v-model="onlyWithFiles" type="checkbox" /> Nur Lieder mit Dateien</label>
        <div v-for="song in visibleSongs" :key="song.id" class="debug-song" role="button" @click="$router.push('/song/' + song.id)">
          <div>{{ song.id }} {{ song.title }}</div>
          <div>
            <span v-for="type in fileTypes" :key="type.label" :class="hasFile(type, song) ? 'debug-ok' : 'debug-missing'">
              {{ hasFile(type, song) ? '✓' : '✗' }} {{ type.label }}
            </span>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script lang="ts">
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { IonButton, IonButtons, IonContent, IonHeader, IonPage, IonToolbar } from '@ionic/vue';
import { defineComponent } from 'vue';
import AppState from '@/AppState';
import ISong from '@/interfaces/ISong';
import songdata from '@/services/songdata';

interface FileType {
  label: string;
  dir: string;
  extension: string;
}

const FILE_TYPES: FileType[] = [
  { label: 'Text', dir: 'songs/html', extension: 'html' },
  { label: 'Bild', dir: 'songs/images', extension: 'gif' },
  { label: 'MIDI', dir: 'songs/midi', extension: 'mid' },
  { label: 'Noten', dir: 'songs/notes', extension: 'pdf' },
];
const files = new Set(__SONGDATA_FILES__);

export default defineComponent({
  name: 'DebugData',
  components: { IonButton, IonButtons, IonContent, IonHeader, IonPage, IonToolbar },
  data() {
    return {
      fileTypes: FILE_TYPES,
      nativeVersion: '',
      onlyWithFiles: false,
    };
  },
  computed: {
    appData(): [string, string][] {
      return [
        ['Plattform', Capacitor.getPlatform()],
        ['Version', this.nativeVersion],
        ['Vollversion (lokal)', AppState.hasBought ? 'Gekauft' : 'Nicht Gekauft'],
        ['Store-Status', AppState.storeStatus],
        ['Preis', AppState.price || '–'],
        ['Scroll-Tempo', String(AppState.scrollSpeed)],
      ];
    },
    songSummary(): [string, string][] {
      const songs = songdata.list;
      return [
        ['Im Verzeichnis', String(songs.length)],
        ['Davon frei', String(songs.filter((song) => song.free).length)],
        ...FILE_TYPES.map((type): [string, string] => [
          `Mit ${type.label}`, `${songs.filter((song) => this.hasFile(type, song)).length} von ${songs.length}`,
        ]),
      ];
    },
    visibleSongs(): ISong[] {
      return songdata.list.filter((song) => !this.onlyWithFiles || FILE_TYPES.some((type) => this.hasFile(type, song)));
    },
  },
  async created() {
    const info = await App.getInfo();
    this.nativeVersion = `${info.version} (${info.build})`;
  },
  methods: {
    hasFile(type: FileType, song: ISong): boolean {
      return files.has(`${type.dir}/${song.id}.${type.extension}`);
    },
  },
});
</script>

<style scoped lang="scss">
h2 {
  margin-top: 28px;
}

td {
  padding: 3px 20px 3px 0;
}

.debug-button {
  background: var(--rondo-accent);
  color: black;
  padding: 12px;
  border-radius: var(--rondo-radius);
  font-size: 16px;
  font-weight: bold;
}

.debug-filter {
  display: block;
  padding: 20px 0 10px;
}

.debug-song {
  padding: 10px 0;
  border-top: 1px solid var(--rondo-divider);

  span {
    margin-right: 12px;
  }
}

.debug-ok {
  color: var(--rondo-success);
}

.debug-missing {
  color: var(--rondo-error);
}
</style>
