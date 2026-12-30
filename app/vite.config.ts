/// <reference types="vitest" />

import vue from '@vitejs/plugin-vue';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

// File names with their exact spelling, for the debug pages. The iOS simulator ignores upper and lower case,
// so a wrong file name would only show up on a real device.
const songdataDir = path.resolve(__dirname, './public/assets/songdata');
const songdataFiles = ['mp3-chords', 'songs/html', 'songs/images', 'songs/midi', 'songs/notes'].flatMap((dir) => {
  const absolute = path.join(songdataDir, dir);
  return fs.existsSync(absolute) ? fs.readdirSync(absolute).map((file) => `${dir}/${file}`) : [];
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue()
  ],
  worker: {
    format: 'iife',
  },
  define: {
    'process.env': {},
    __SONGDATA_FILES__: JSON.stringify(songdataFiles)
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'assets': path.resolve(__dirname, './public/assets'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom'
  }
});
