describe('Menu', () => {
  it('opens all menu entries and returns to the menu', () => {
    cy.visitApp('/songlist');
    cy.get('.about-icon').click();
    cy.location('pathname').should('eq', '/menu');

    [
      ['Vollversion freischalten', '/payment'],
      ['Songeinstellungen', '/song-settings'],
      ['Über das Rondo', '/about'],
    ].forEach(([label, path]) => {
      cy.contains('.menu-item', label).click();
      cy.location('pathname').should('eq', path);
      cy.get('.rondo-back-button').filter(':visible').first().click();
      cy.location('pathname').should('eq', '/menu');
    });
  });

  it('shows the app version', () => {
    cy.readFile('package.json').then(pkg => {
      cy.visitApp('/menu');
      cy.contains('.version', `APP Version ${pkg.version}`).should('be.visible');
    });
  });
});

describe('Payment', () => {
  it('offers the full version in the free version', () => {
    cy.visitApp('/payment');
    cy.contains('.rondo-buy-button', 'Vollversion kaufen').should('be.visible');
    cy.contains('a', 'Kauf wiederherstellen').should('be.visible');
    cy.contains('Lokaler Kaufstatus:').parent().should('contain.text', 'Nicht Gekauft');
  });

  it('thanks for the purchase in the full version', () => {
    cy.visitApp('/payment', { fullVersion: true });
    cy.contains('Vielen Dank, dass du die Vollversion gekauft hast').should('be.visible');
    cy.get('.rondo-buy-button').should('not.exist');
  });
});

describe('Song settings', () => {
  it('stores the scroll speed persistently', () => {
    cy.visitApp('/song-settings');
    cy.get('.speed-input').filter(':visible').type('{selectall}8').blur();
    cy.get('.speed-slider').filter(':visible').should('have.value', '8');

    cy.reload();
    cy.get('.speed-input').filter(':visible').should('have.value', '8');
    cy.get('.speed-slider').filter(':visible').should('have.value', '8');
  });
});

describe('About', () => {
  it('shows information about the Rondo and opens external links in a new window', () => {
    cy.visitApp('/about');
    cy.contains('h1', 'Über das Rondo').should('be.visible');
    cy.contains('a', 'rondo-verlag.ch')
      .should('have.attr', 'href', 'https://www.rondo-verlag.ch/')
      .and('have.attr', 'target', '_blank');
  });
});
