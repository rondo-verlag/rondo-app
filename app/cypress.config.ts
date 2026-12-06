import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    // `npm run test:e2e` builds the app and serves it with `vite preview` on this port
    baseUrl: 'http://localhost:4173',
    specPattern: 'tests/e2e/specs/**/*.cy.ts',
    supportFile: 'tests/e2e/support/e2e.ts',
    videosFolder: 'tests/e2e/videos',
    screenshotsFolder: 'tests/e2e/screenshots',
    video: false,
    viewportWidth: 390,
    viewportHeight: 844,
  },
});
