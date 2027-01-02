<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button @click="goBack()" class="rondo-back-button" aria-label="Zurück">
            <i class="icon rondo-icon-arrow"></i>
          </ion-button>
        </ion-buttons>
        <ion-buttons slot="end" class="rondo-header-buttons-right" v-if="section === 'text'">
          <ion-button ion-button :href="currentSong.links.youtube" v-if="currentSong?.links?.youtube" aria-label="Auf YouTube ansehen">
            <i class="icon rondo-icon-youtube"></i>
          </ion-button>
          <ion-button ion-button @click="toggleChords()" aria-label="Akkorde ein- oder ausblenden">
            <i class="icon rondo-icon-show-chord"></i>
          </ion-button>
          <ion-button ion-button @click="startAutoScroll()" v-if="!isScrolling" aria-label="Automatisch scrollen">
            <i class="icon rondo-icon-scroll"></i>
          </ion-button>
          <ion-button ion-button @click="stopAutoScroll()" v-if="isScrolling" aria-label="Automatisches Scrollen stoppen">
            <i class="icon rondo-icon-scroll icon--active"></i>
          </ion-button>
        </ion-buttons>
        <ion-buttons slot="end" class="rondo-header-buttons-right" v-if="section === 'notes'">
          <ion-button ion-button @click="startSong()" v-if="!isPlaying" aria-label="Lied abspielen">
            <i class="icon rondo-icon-listen"></i>
          </ion-button>
          <ion-button ion-button @click="stopSong()" v-if="isPlaying" aria-label="Wiedergabe stoppen">
            <i class="icon rondo-icon-listen icon--active"></i>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" v-show="section === 'text'">
      <SongSwiper :songs="songs" :song-id="currentSongId" :auto-scrolling="isScrolling" @song-changed="songChanged" />
    </ion-content>

    <ion-content :fullscreen="true" v-if="section === 'chords'" :class="'orientation--' + orientation">
      <SongChords v-if="currentSong" :chords="currentSong.chords" />
    </ion-content>

    <ion-content :fullscreen="true" v-if="section === 'notes'" class="notes-page">
      <PdfViewer v-if="currentSong" :src="`/assets/songdata/songs/notes/${currentSong.id}.pdf`" @fullscreen="onNotesFullscreen" />
    </ion-content>

    <ion-footer>
      <ion-toolbar>
        <div class="rondo-tabs">
          <span role="button" aria-label="Liedtext" @click="section='text'" :class="{'rondo-tab--selected': section === 'text'}"><i class="rondo-icon-text"></i></span>
          <span role="button" aria-label="Akkorde" @click="section='chords'" :class="{'rondo-tab--selected': section === 'chords'}"><i class="rondo-icon-chords"></i></span>
          <span role="button" aria-label="Noten" @click="section='notes'" :class="{'rondo-tab--selected': section === 'notes'}"><i class="rondo-icon-notes"></i></span>
        </div>
      </ion-toolbar>
    </ion-footer>
  </ion-page>
</template>

<script lang="ts">
import {
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonPage,
  IonToolbar,
  useBackButton
} from '@ionic/vue';
import { App } from '@capacitor/app';
import { defineComponent, ref } from 'vue';

import AppState from '@/AppState';
import { useOrientation } from '@/composables/useOrientation';
import { useSongScroll } from '@/composables/useSongScroll';
import ISong from '@/interfaces/ISong';
import ChordService from '@/services/chord.service';
import FullscreenService from '@/services/fullscreen.service';
import midiService from '@/services/midi.service';
import songdata from '@/services/songdata';
import PdfViewer from '@/views/PdfViewerComponent.vue';
import SongChords from '@/views/SongChords.vue';
import SongSwiper from '@/views/SongSwiper.vue';

type Section = 'text' | 'chords' | 'notes';

export default defineComponent({
  name: 'Song',
  components: {
    IonButton,
    IonButtons,
    IonContent,
    IonFooter,
    IonHeader,
    IonPage,
    IonToolbar,
    PdfViewer,
    SongChords,
    SongSwiper,
  },
  setup() {
    const section = ref<Section>('text');
    return {
      section,
      orientation: useOrientation(),
      ...useSongScroll(() => section.value === 'text'),
    };
  },
  data() {
    return {
      currentSongId: parseInt(this.$route.params.id as string),
      isPlaying: false,
      removeListeners: () => {},
    };
  },
  computed: {
    songs(): ISong[] {
      return (songdata.list || []).filter((song) => !song.alternative && (AppState.hasBought || song.free));
    },
    currentSong(): ISong | undefined {
      return this.songs.find((song) => song.id === this.currentSongId);
    },
  },
  mounted() {
    // Replaces the default of Ionic, which would always leave the song
    const backButton = useBackButton(10, () => {
      this.goBack();
    });

    // stop song if user closes app
    const appState = App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        this.stopSong();
        ChordService.stop();
      }
    });

    // Only remove our own listeners: Ionic needs its own one for the back button on the other pages
    this.removeListeners = () => {
      backButton.unregister();
      appState.then((listener) => listener.remove());
    };
  },
  unmounted() {
    this.stopSong();
    ChordService.stop();
    FullscreenService.exit();
    this.removeListeners();
  },
  methods: {
    songChanged(songId: number) {
      this.currentSongId = songId;
      this.stopAutoScroll();
      this.stopSong();
    },
    toggleChords() {
      document.body.classList.toggle('rondo-show-chords');
    },
    goBack() {
      if (this.$route.name !== 'Song') {
        // already leaving, e.g. after a second press
        return;
      }
      if (this.section === 'text') {
        this.$router.back();
      } else {
        this.section = 'text';
      }
    },
    onNotesFullscreen(isFullscreen: boolean) {
      if (isFullscreen) {
        FullscreenService.enter();
      } else {
        FullscreenService.exit();
      }
    },

    // Playback
    async startSong() {
      this.stopSong();
      this.isPlaying = true;
      try {
        const midiUrl = '/assets/songdata/songs/midi/' + this.currentSongId + '.mid';
        await midiService.play(midiUrl, () => this.stopSong());
      } catch (e) {
        console.error('Failed to start song', e);
        this.isPlaying = false;
      }
    },
    stopSong() {
      midiService.stop();
      this.isPlaying = false;
    },
  }
});
</script>
