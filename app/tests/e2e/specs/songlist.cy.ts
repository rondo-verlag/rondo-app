describe('Song list', () => {
  it('redirects the root url to the song list', () => {
    cy.visitApp('/');
    cy.location('pathname').should('eq', '/songlist');
    cy.get('#song-search-input').should('be.visible');
  });

  describe('free version', () => {
    beforeEach(() => {
      cy.visitApp('/songlist');
    });

    it('lists all free songs and marks the others as part of the full version', () => {
      cy.songIndex().then(index => {
        const freeSongs = index.list.filter(song => song.free);
        const paidSongs = index.list.filter(song => !song.free);

        cy.get('.rondo-list').first().find('ion-item').should('have.length', freeSongs.length);
        if (paidSongs.length > 0) {
          cy.get('.rondo-list--not-available ion-item').should('have.length', paidSongs.length);
          cy.contains('.rondo-list--not-available ion-list-header', 'Vollversion').should('exist');
        }
      });
    });

    it('searches songs by title', () => {
      cy.firstSong(song => song.free).then(song => {
        cy.get('#song-search-input').type(song.title.toLowerCase());
        cy.get('.rondo-list').first().find('ion-item').should('contain.text', song.title);
        cy.get('.rondo-list ion-item').each(item => {
          expect(item.text().toLowerCase()).to.contain(song.title.toLowerCase());
        });
      });
    });

    it('searches songs by page number', () => {
      cy.firstSong(song => song.free && !!song.pageRondo2021).then(song => {
        cy.get('#song-search-input').type(String(song.pageRondo2021));
        cy.get('.rondo-list').first().find('ion-item').should('contain.text', song.title);
      });
    });

    it('clears the search', () => {
      cy.get('#song-search-input').type('xyz-kein-lied-heisst-so');
      cy.get('.rondo-list ion-item').should('not.exist');

      cy.get('.clear-search').click();
      cy.get('#song-search-input').should('have.value', '');
      cy.get('.rondo-list ion-item').should('have.length.greaterThan', 0);
      cy.get('.clear-search').should('not.exist');
    });

    it('opens the menu via the logo', () => {
      cy.get('.about-icon').click();
      cy.location('pathname').should('eq', '/menu');
    });
  });

  describe('full version', () => {
    it('lists all songs in one list', () => {
      cy.visitApp('/songlist', { fullVersion: true });
      cy.songIndex().then(index => {
        cy.get('.rondo-list').should('have.length', 1);
        cy.get('.rondo-list ion-item').should('have.length', index.list.length);
        cy.get('.rondo-list--not-available').should('not.exist');
      });
    });
  });
});
