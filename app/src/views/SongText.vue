<template>
  <div class="songtext">
    <img :src="'/assets/songdata/songs/images/'+song.id+'.gif'" class="song-image" />
    <div class="ion-padding">
      <h3 class="song-title">{{song.title}}</h3>
      <div class="page-numbers">
        <span v-html="pageNumbers"></span>
      </div>
      <div class="song-html">
        <div v-html="html"></div>
        <br />
        <div class="copyright" v-if="song.license">{{song.license}}</div>
        <div class="report-error-link">
          &mdash;<br />
          <browserlink :url="'mailto:app@rondo-verlag.ch?subject=Feedback zum Lied ' + encodeURIComponent(song.title) + ' (Rondo App ' + appVersion + ')'">
            Fehler gefunden?
          </browserlink>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import ISong from '@/interfaces/ISong';
import BrowserLink from "@/views/BrowserLink.vue";

export default defineComponent({
  name: 'Songtext',
  components: { Browserlink: BrowserLink },
  props: {
    song: { type: Object as PropType<ISong>, required: true }
  },
  data(): { html: string | null } {
    return {
      html: null
    };
  },
  inject: ['appVersion'],
  computed: {
    pageNumbers(): string {
      const pages = [];
      if (this.song.pageRondo2024) {
        pages.push('<span class="rondo-pink">' + this.song.pageRondo2024 + '</span>');
      }
      if (this.song.pageRondo2021) {
        pages.push('<span class="rondo-yellow">' + this.song.pageRondo2021 + '</span>');
      }
      if (this.song.pageRondo2017) {
        pages.push('<span class="rondo-orange">' + this.song.pageRondo2017 + '</span>');
      }
      if (this.song.pageRondoGreen) {
        pages.push('<span class="rondo-green">' + this.song.pageRondoGreen + '</span>');
      }
      if (this.song.pageRondoBlue) {
        pages.push('<span class="rondo-blue">' + this.song.pageRondoBlue + '</span>');
      }
      if (this.song.pageRondoRed) {
        pages.push('<span class="rondo-red">' + this.song.pageRondoRed + '</span>');
      }
      return pages.join('&nbsp;|&nbsp;');
    }
  },
  mounted: function() {
    fetch('/assets/songdata/songs/html/' + this.song.id + '.html')
      .then(response => response.text())
      .then(data => this.html = data);
  }
});
</script>
