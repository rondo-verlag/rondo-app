import { createRouter, createWebHistory } from '@ionic/vue-router';
import { RouteRecordRaw } from 'vue-router';
import { Capacitor } from '@capacitor/core';
import SongList from "@/views/SongList.vue";
import AboutCard from "@/views/AboutCard.vue";
import SongCard from "@/views/SongCard.vue";
import MenuList from "@/views/MenuList.vue";
import PaymentCard from "@/views/PaymentCard.vue";
import SongSettingsCard from "@/views/SongSettingsCard.vue";
import ViewSettingsCard from "@/views/ViewSettingsCard.vue";

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    redirect: '/songlist'
  },
  {
    path: '/songlist',
    name: 'Lieder',
    component: SongList
  },
  {
    path: '/song/:id',
    name: 'Song',
    component: SongCard
  },
  {
    path: '/menu',
    name: 'MenuList',
    component: MenuList
  },
  {
    path: '/payment',
    name: 'PaymentCard',
    component: PaymentCard
  },
  {
    path: '/view-settings',
    name: 'ViewSettingsCard',
    component: ViewSettingsCard
  },
  {
    path: '/song-settings',
    name: 'SongSettingsCard',
    component: SongSettingsCard
  },
  {
    path: '/about',
    name: 'About',
    component: AboutCard
  }
];

// Set by the native app, only true in debug builds
if (Capacitor.DEBUG) {
  routes.push(
    {
      path: '/debug',
      name: 'DebugData',
      component: () => import('@/views/DebugData.vue')
    },
    {
      path: '/debug/chords',
      name: 'DebugChords',
      component: () => import('@/views/DebugChords.vue')
    }
  );
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
});

export default router;
