import type ISong from '../../../src/interfaces/ISong';
import type ISongindex from '../../../src/interfaces/ISongindex';

// The song index is read at runtime, so the tests work with the public placeholder data
// as well as with the real song data that is injected by the build pipeline.
const SONG_INDEX = 'public/assets/songdata/songs/song-index.json';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Opens a path of the app as free version or as full version. */
      visitApp(path: string, options?: { fullVersion?: boolean }): Chainable<AUTWindow>;
      /** Reads the song index bundled with the app. */
      songIndex(): Chainable<ISongindex>;
      /** Returns the first main song (no alternative title) that matches the filter. */
      firstSong(filter: (song: ISong) => boolean): Chainable<ISong>;
    }
  }
}

Cypress.Commands.add('visitApp', (path: string, options: { fullVersion?: boolean } = {}) => {
  return cy.visit(path, {
    onBeforeLoad(win) {
      // Capacitor Preferences uses the localStorage on the web
      win.localStorage.setItem('CapacitorStorage.hasBought', options.fullVersion ? 'true' : 'false');
    },
  });
});

Cypress.Commands.add('songIndex', () => cy.readFile<ISongindex>(SONG_INDEX));

Cypress.Commands.add('firstSong', (filter: (song: ISong) => boolean) => {
  return cy.songIndex().then(index => {
    const song = index.list.find(s => !s.alternative && filter(s));
    expect(song, 'matching song in song-index.json').not.to.equal(undefined);
    return song as ISong;
  });
});

// Native plugins like the status bar are not implemented in the browser.
// Ignore exactly these errors, everything else still fails the test.
Cypress.on('uncaught:exception', (error) => {
  if (/not implemented on web/i.test(error.message)) {
    return false;
  }
  return undefined;
});

export {};
