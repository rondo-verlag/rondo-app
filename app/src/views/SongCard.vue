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
          <ion-button ion-button :href="currentSong.links.youtube" v-if="currentSong && currentSong?.links?.youtube" aria-label="Auf YouTube ansehen">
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
      <div class="content-wrapper" :class="'orientation--' + orientation">
        <!-- @vue-expect-error swiper-vue's PropType typing for `virtual` incorrectly resolves to `undefined` -->
        <swiper
          v-if="songs.length > 0"
          :key="swiperKey"
          :modules="[VirtualModule]"
          :slides-per-view="1"
          :space-between="0"
          :initial-slide="initialIndex"
          @slide-change="slideChanged"
          @swiper="setSwiperInstance"
          :width="windowWidth"
          :virtual="true"
        >
          <swiper-slide v-for="(song, index) in songs" :key="song.id" :virtualIndex="index">
            <ScrollableContent @click="exitFullscreen()" :class="{'scrolling': isScrolling}" :auto-scrolling="isScrolling" @onScrollUp="scrollUp()" @onScrollDown="scrollDown()">
              <Songtext :song="song"></Songtext>
              <br>
            </ScrollableContent>
          </swiper-slide>
        </swiper>
      </div>
    </ion-content>

    <ion-content :fullscreen="true" v-if="section === 'chords'" :class="'orientation--' + orientation">
      <div class="chord-list">
        <template v-for="chord in currentSong.chords" :key="chord">
          <i :class="'rondo-icon-chord-' + chord.replace('+','plus')" role="button" :aria-label="'Akkord ' + chord + ' abspielen'" @click="playChord(chord)"></i>
        </template>
      </div>
    </ion-content>

    <ion-content :fullscreen="true" v-if="section === 'notes'" class="notes-page" :class="'orientation--' + orientation">
      <PdfViewer :src="`/assets/songdata/songs/notes/${currentSong.id}.pdf`" @fullscreen="onNotesFullscreen" />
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
  IonContent,
  IonHeader,
  IonPage,
  IonToolbar,
  IonButton,
  IonButtons,
  IonFooter,
  useBackButton
} from '@ionic/vue';
import { defineComponent } from 'vue';
import { Swiper, SwiperSlide } from 'swiper/vue';
import songdata from '@/services/songdata';
import { isPlatform } from '@ionic/vue';
import { KeepAwake } from '@capacitor-community/keep-awake';

import 'swiper/css';
import 'swiper/css/virtual';

import ISong from '@/interfaces/ISong';

import { Swiper as SwiperInstance } from 'swiper';
import { Virtual as VirtualModule } from 'swiper/modules';
import AppState from "@/AppState";
import SongText from "@/views/SongText.vue";
import ScrollableContent from "@/views/ScrollableContent.vue";
import { StatusBar } from '@capacitor/status-bar';
import { ScreenOrientation } from '@capacitor/screen-orientation';

import midiService from '@/services/midi.service';
import { App } from "@capacitor/app";
import PdfViewer from "@/views/PdfViewerComponent.vue";


export default defineComponent({
  name: 'Song',
  components: {
    ScrollableContent,
    Songtext: SongText,
    IonContent,
    IonHeader,
    IonPage,
    IonToolbar,
    IonButtons,
    IonButton,
    IonFooter,
    Swiper,
    SwiperSlide,
    PdfViewer,
  },
  data(): {
    swiperInstance: SwiperInstance;
    section: string;
    isPlaying: boolean;
    scrollElement: Element | null;
    isScrolling: boolean;
    scrollAnimationFrame: number | null;
    scrollAnimationLastTime: number | null;
    scrollRemainder: number;
    lastScrollPosition: number;
    scrollStuckSince: number | null;
    currentSongId: number;
    initialIndex: number;
    playingChord: HTMLAudioElement | null;
    windowWidth: number;
    orientation: 'portrait' | 'landscape';
    swiperKey: number;
    removeListeners: () => void;
  } {
    return {
      swiperInstance: null,
      section: 'text',
      isPlaying: false,
      scrollElement: null,
      isScrolling: false,
      scrollAnimationFrame: null,
      scrollAnimationLastTime: null,
      scrollRemainder: 0,
      lastScrollPosition: -1,
      scrollStuckSince: null,
      currentSongId: 0,
      initialIndex: 0,
      playingChord: null,
      windowWidth: 0,
      orientation: 'portrait',
      swiperKey: 0,
      removeListeners: () => {},
    };
  },
  setup() {
    return {
      VirtualModule
    };
  },
  computed: {
    hasBought(): boolean {
      return AppState.hasBought;
    },
    songs(): ISong[] {
      if (this.hasBought) {
        return (songdata.list || []).filter((song: ISong) => !song.alternative);
      } else {
        return (songdata.list || []).filter((song: ISong) => !song.alternative && song.free);
      }
    },
    currentSong(): ISong {
      return this.songs.find((song: ISong) => song.id == this.currentSongId);
    },
    scrollSpeedFactor(): number {
      // AppState.scrollSpeed is a 1-10 dial: speed 1 is the historical baseline
      // (1px per tick), scaling linearly up to 10x at speed 10.
      return AppState.scrollSpeed;
    },
  },
  mounted() {
    this.section = 'text';
    this.windowWidth = window.innerWidth;
    this.currentSongId = parseInt(this.$route.params.id as string);
    this.initialIndex = this.songs.findIndex((song: ISong) => song.id == this.currentSongId);
    if (this.swiperInstance) {
      this.swiperInstance.slideTo(this.initialIndex, 0);
    }

    // Replaces the default of Ionic, which would always leave the song
    const backButton = useBackButton(10, () => {
      this.goBack();
    });

    // stop song if user closes app
    const appState = App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        this.stopSong();
        this.stopChords();
      }
    });

    // handle screen rotations
    const screenOrientation = ScreenOrientation.addListener('screenOrientationChange', (orientation) => {
      this.orientationChanged(orientation.type);
    });

    // Only remove our own listeners: Ionic needs its own one for the back button on the other pages
    this.removeListeners = () => {
      backButton.unregister();
      appState.then((listener) => listener.remove());
      screenOrientation.then((listener) => listener.remove());
    };
    window.addEventListener('keydown', this.handleSongtextArrowScroll);
    this.orientationChanged();
  },
  unmounted() {
    if (this.playingChord) {
      this.playingChord.pause();
      this.playingChord = null;
    }
    if (this.isScrolling) {
        this.stopAutoScroll();
    }
    this.stopSong();
    this.stopChords();
    this.exitFullscreen();
    window.removeEventListener('keydown', this.handleSongtextArrowScroll);
    this.removeListeners();
  },
  methods: {
    handleSongtextArrowScroll: function(event: KeyboardEvent) {
      if (this.section !== 'text') {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      this.scrollElement = document.querySelector('.swiper-slide-active .scrollable');
      if (!this.scrollElement) {
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.scrollDown();
        this.scrollBy(120);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.scrollUp();
        this.scrollBy(-120);
      }
    },
    orientationChanged: async function(type?: string) {
      const orientationType = type || (await ScreenOrientation.orientation()).type;
      if (orientationType === 'landscape-primary' || orientationType === 'landscape-secondary') {
        this.orientation = 'landscape';
      } else {
        this.orientation = 'portrait';
      }
      // Hide swiper during orientation animation, then update width once after layout settles
      setTimeout(() => {
        this.windowWidth = window.innerWidth;
        if (this.swiperInstance) {
          this.initialIndex = this.swiperInstance.activeIndex;
        }
        this.swiperKey++;
      }, 350);
    },
    slideChanged: function() {
      if (this.swiperInstance) {
        if (this.songs[this.swiperInstance.activeIndex]) {
          this.currentSongId = this.songs[this.swiperInstance.activeIndex].id;
        }
        this.stopAutoScroll();
        this.stopSong();
      }
    },
    setSwiperInstance: function (swiper: any) {
      this.swiperInstance = swiper;
    },
    toggleChords: function() {
        if (this.section == 'text') {
            document.body.classList.toggle('rondo-show-chords');
        }
    },
    goBack: function () {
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

    // Scrolling
    scrollUp: function() {
        this.exitFullscreen();
    },
    scrollDown: function() {
        this.enterFullscreen();
    },
    getScrollPosition: function() {
        if (this.scrollElement) {
            return this.scrollElement.scrollTop;
        } else {
            return 0;
        }
    },
    scrollBy: function(y: number) {
        if (this.scrollElement) {
            this.scrollElement.scrollTop = this.getScrollPosition() + y;
        }
    },
    getScrollSpeedPxPerSecond: function() {
        // Historically autoscroll moved 1px every 40ms (chords shown) or every
        // 80ms (chords hidden); keep that as the baseline rate for speed 5/10.
        const baseIntervalMs = document.body.classList.contains('rondo-show-chords') ? 40 : 80;
        return (1000 / baseIntervalMs) * this.scrollSpeedFactor;
    },
    startAutoScroll: async function() {
        if (this.section != 'text') {
            return;
        }
        await KeepAwake.keepAwake();
        this.enterFullscreen();
        this.isScrolling = true;
        this.scrollRemainder = 0;
        this.scrollAnimationLastTime = null;
        this.scrollStuckSince = null;
        this.scrollElement = document.querySelector('.swiper-slide-active .scrollable');
        this.lastScrollPosition = this.getScrollPosition();

        // Driven by requestAnimationFrame (synced to the display's own refresh
        // rate) and by real elapsed time rather than a fixed setInterval tick,
        // so the scroll speed stays constant and smooth even if a frame is
        // delayed, instead of the jerky "stall, then jump" look a timer gives.
        const step = (timestamp: number) => {
            if (!this.isScrolling) {
                return;
            }
            if (this.scrollAnimationLastTime === null) {
                this.scrollAnimationLastTime = timestamp;
            }
            const deltaMs = timestamp - this.scrollAnimationLastTime;
            this.scrollAnimationLastTime = timestamp;

            this.scrollRemainder += this.getScrollSpeedPxPerSecond() * deltaMs / 1000;
            const pixels = Math.floor(this.scrollRemainder);
            if (pixels > 0) {
                this.scrollRemainder -= pixels;
                this.scrollBy(pixels);
            }

            const currentPosition = this.getScrollPosition();
            if (currentPosition === this.lastScrollPosition) {
                if (this.scrollStuckSince === null) {
                    this.scrollStuckSince = timestamp;
                } else if (timestamp - this.scrollStuckSince > 500) {
                    // reached the end of the scrollable content
                    this.stopAutoScroll();
                    return;
                }
            } else {
                this.scrollStuckSince = null;
                this.lastScrollPosition = currentPosition;
            }

            this.scrollAnimationFrame = requestAnimationFrame(step);
        };
        this.scrollAnimationFrame = requestAnimationFrame(step);
    },
    stopAutoScroll: function() {
        KeepAwake.allowSleep();
        this.isScrolling = false;
        if (this.scrollAnimationFrame !== null) {
            cancelAnimationFrame(this.scrollAnimationFrame);
            this.scrollAnimationFrame = null;
        }
        this.scrollAnimationLastTime = null;
        this.scrollStuckSince = null;
        this.lastScrollPosition = -1;
        this.scrollRemainder = 0;
        this.exitFullscreen();
    },
    exitFullscreen: function() {
        document.body.classList.remove('rondo-fullscreen');
        if (isPlatform('ios')) {
          // only for ios, there is a bug in android
          StatusBar.show();
        }
    },
    onNotesFullscreen: function(isFullscreen: boolean) {
      if (isFullscreen) {
        this.enterFullscreen();
      } else {
        this.exitFullscreen();
      }
    },
    enterFullscreen: function() {
        document.body.classList.add('rondo-fullscreen');
        if (isPlatform('ios')) {
          // only for ios, there is a bug in android
          StatusBar.hide();
        }
    },

    // Playback
    playChord: function(chord: string) {
      this.stopChords();
      this.playingChord = new Audio('assets/songdata/mp3-chords/' + chord + '.mp3');
      this.playingChord.play();
    },
    stopChords: function () {
      if (this.playingChord) {
        this.playingChord.pause();
      }
    },
    startSong: async function() {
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
    stopSong: function() {
      midiService.stop();
      this.isPlaying = false;
    },
  }
});
</script>

<style lang="scss">
ion-header {
  top: 0;
  -webkit-transition: top 0.5s;
  transition: top 0.5s;
}

ion-footer {
  bottom: 0;
  -webkit-transition: bottom 0.5s;
  transition: bottom 0.5s;
}

.rondo-header-buttons-right i.icon {
  font-size: 28px;
    color: wheat;
}

.rondo-tabs {
  color: white;
  display: -webkit-box;
  display: flex;
  justify-content: space-evenly;
  -webkit-justify-content: space-around;

  i {
    font-size: 28px;
  }
}

.rondo-tab--selected {
  i {
    color: darkorange;
  }
}

.content-wrapper {
  height: 100%;
  top: 0;
  position: absolute;
}

.swiper {
  height: 100%;
}

.swiper-slide {
  background: #000;
  color: white;
}

.notes-page {
  --background: white;
}

// -- classes outside of page

.rondo-fullscreen {
  ion-header {
    top: -100px;
  }

  ion-footer {
    bottom: -100px;
  }
}

.rondo-show-chords .rondo-header-buttons-right .icon.rondo-icon-show-chord {
  color: darkorange !important;
}

.chord-list {
  font-size: 35vw;
  padding-top: 20px;

  i {
    width: 33%;
    display: inline-block;
    text-align: center;
  }
}

.orientation--landscape .chord-list {
  font-size: 24vw;

  i {
    width: 20%;
  }
}
</style>
