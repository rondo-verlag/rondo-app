<template>
  <div class="content-wrapper" :class="'orientation--' + orientation">
    <swiper
      v-if="songs.length > 0"
      :key="swiperKey"
      :modules="[VirtualModule]"
      :slides-per-view="1"
      :space-between="0"
      :initial-slide="initialIndex"
      @slide-change="slideChanged"
      :width="windowWidth"
      :virtual="true"
    >
      <swiper-slide v-for="(song, index) in songs" :key="song.id" :virtualIndex="index">
        <ScrollableContent
          :class="{'scrolling': autoScrolling}" :auto-scrolling="autoScrolling"
          @click="exitFullscreen()" @onScrollUp="exitFullscreen()" @onScrollDown="enterFullscreen()"
        >
          <SongText :song="song"></SongText>
          <br>
        </ScrollableContent>
      </swiper-slide>
    </swiper>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref } from 'vue';
import { Swiper as SwiperInstance } from 'swiper';
import { Virtual as VirtualModule } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/vue';
import 'swiper/css';
import 'swiper/css/virtual';

import ISong from '@/interfaces/ISong';
import { useOrientation } from '@/composables/useOrientation';
import FullscreenService from '@/services/fullscreen.service';
import ScrollableContent from '@/views/ScrollableContent.vue';
import SongText from '@/views/SongText.vue';

/** The song texts side by side, swipe to get to the next song */
export default defineComponent({
  name: 'SongSwiper',
  components: { ScrollableContent, SongText, Swiper, SwiperSlide },
  props: {
    songs: { type: Array as PropType<ISong[]>, required: true },
    songId: { type: Number, required: true },
    autoScrolling: { type: Boolean, default: false },
  },
  emits: {
    songChanged: (songId: number) => typeof songId === 'number',
  },
  setup(props, { emit }) {
    const getIndex = () => props.songs.findIndex((song) => song.id === props.songId);

    const windowWidth = ref(window.innerWidth);
    const initialIndex = ref(getIndex());
    const swiperKey = ref(0);

    const orientation = useOrientation(() => {
      // Build the swiper again with the new width, once the rotation has settled
      setTimeout(() => {
        windowWidth.value = window.innerWidth;
        initialIndex.value = getIndex();
        swiperKey.value++;
      }, 350);
    });

    const slideChanged = (swiper: SwiperInstance) => {
      const song = props.songs[swiper.activeIndex];
      if (song) {
        emit('songChanged', song.id);
      }
    };

    return {
      VirtualModule,
      orientation,
      windowWidth,
      initialIndex,
      swiperKey,
      slideChanged,
      enterFullscreen: () => FullscreenService.enter(),
      exitFullscreen: () => FullscreenService.exit(),
    };
  },
});
</script>
