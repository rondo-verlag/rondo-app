describe('Song', () => {
  beforeEach(() => {
    cy.visitApp('/songlist');
  });

  it('opens a song from the list and shows its text', () => {
    cy.firstSong(song => song.free).then(song => {
      cy.get('#song-search-input').type(song.title);
      cy.contains('.rondo-list ion-item', song.title).click();

      cy.location('pathname').should('eq', `/song/${song.id}`);
      cy.get('.swiper-slide-active .song-title').should('have.text', song.title);
      cy.get('.swiper-slide-active .song-html').should('not.be.empty');
      cy.get('.swiper-slide-active .song-image')
        .should('have.attr', 'src', `/assets/songdata/songs/images/${song.id}.gif`);
    });
  });

  it('toggles the chords', () => {
    cy.firstSong(song => song.free).then(song => {
      cy.visitApp(`/song/${song.id}`);
      cy.get('.swiper-slide-active .song-title').should('have.text', song.title);

      cy.get('.rondo-icon-show-chord').click();
      cy.get('body').should('have.class', 'rondo-show-chords');
      cy.get('.rondo-icon-show-chord').click();
      cy.get('body').should('not.have.class', 'rondo-show-chords');
    });
  });

  it('switches between text, chords and notes', () => {
    cy.firstSong(song => song.free && song.chords.length > 0).then(song => {
      cy.visitApp(`/song/${song.id}`);

      cy.get('.rondo-tabs .rondo-icon-chords').click();
      cy.get('.rondo-tabs .rondo-tab--selected .rondo-icon-chords').should('exist');
      cy.get('.chord-list i').should('have.length', song.chords.length);

      cy.get('.rondo-tabs .rondo-icon-notes').click();
      cy.get('.notes-page .pdf-viewer').should('exist');
      cy.get('.rondo-icon-listen').should('be.visible');

      cy.get('.rondo-tabs .rondo-icon-text').click();
      cy.get('.rondo-tabs .rondo-tab--selected .rondo-icon-text').should('exist');
      cy.get('.rondo-icon-show-chord').should('be.visible');
    });
  });

  it('starts and stops auto scroll', () => {
    cy.firstSong(song => song.free).then(song => {
      cy.visitApp(`/song/${song.id}`);
      cy.get('.swiper-slide-active .song-title').should('have.text', song.title);

      cy.get('.rondo-icon-scroll').filter(':visible').click();
      cy.get('.rondo-icon-scroll.icon--active').should('be.visible');
      cy.get('body').should('have.class', 'rondo-fullscreen');

      // the header is moved out of view in fullscreen mode
      cy.get('.rondo-icon-scroll.icon--active').click({ force: true });
      cy.get('.rondo-icon-scroll.icon--active').should('not.exist');

      // tapping the song text leaves fullscreen mode
      cy.get('.swiper-slide-active .song-title').click();
      cy.get('body').should('not.have.class', 'rondo-fullscreen');
    });
  });

  it('returns to the song list with the back button', () => {
    cy.firstSong(song => song.free).then(song => {
      cy.get('#song-search-input').type(song.title);
      cy.contains('.rondo-list ion-item', song.title).click();
      cy.location('pathname').should('eq', `/song/${song.id}`);

      cy.get('.rondo-back-button').filter(':visible').first().click();
      cy.location('pathname').should('eq', '/songlist');
      cy.get('#song-search-input').should('be.visible');
    });
  });
});
