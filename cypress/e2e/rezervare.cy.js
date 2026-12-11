// KAN-36: test end-to-end – un cercetător se loghează, rezervă
// „Laborator Robotică” (fără aprobare) și apoi anulează rezervarea,
// ca testul să poată fi rulat din nou pe același interval.

const EMAIL = 'ana.popescu@univ.ro';
const PAROLA = 'Parola123!';
const RESURSA = 'Laborator Robotică';
const SCOP = 'Test automat Cypress';

// O zi lucrătoare de peste o săptămână, în formatul inputului (YYYY-MM-DD).
function ziLucratoare() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

describe('Rezervarea unei resurse (KAN-36)', () => {
  it('se loghează, rezervă Laborator Robotică și anulează rezervarea', () => {
    // 1. Login
    cy.visit('/');
    cy.contains('h2', 'Autentificare').should('be.visible');
    cy.get('input[autocomplete="username"]').type(EMAIL);
    cy.get('input[autocomplete="current-password"]').type(PAROLA);
    cy.get('button.login-submit').click();
    cy.contains('h1', 'Catalog resurse').should('be.visible');

    // 2. Butonul „Rezervă” de pe cardul resursei
    cy.contains('.card-title', RESURSA)
      .parents('.card')
      .contains('button', 'Rezervă')
      .click();
    cy.contains('h2', 'Rezervare nouă').should('be.visible');

    // 3. Data, intervalul 14–16 și scopul
    cy.contains('label', 'Data').find('input').type(ziLucratoare());
    cy.contains('label', 'De la').find('select').select('14');
    cy.contains('label', 'Până la').find('select').select('16');
    cy.contains('Interval liber').should('be.visible');
    cy.contains('label', 'Titlul lucrării').find('input').type(SCOP);

    // 4. Confirmarea
    cy.contains('button', 'Confirmă rezervarea').click();
    cy.contains('Rezervare confirmată').should('be.visible');
    cy.contains('Rezervarea ta a fost salvată cu succes.').should('be.visible');

    // 5. Rezervarea apare în „Rezervările mele”, cu statusul „Aprobată”
    cy.contains('button', 'Vezi rezervările mele').click();
    cy.get('.rs-card')
      .filter(`:contains("${RESURSA}")`)
      .filter(':contains("14:00")')
      .first()
      .as('rezervare');
    cy.get('@rezervare').should('contain', 'Aprobată');

    // 6. Curățenie: anulăm rezervarea creată de test
    cy.get('@rezervare').contains('button', 'Anulează').click();
    cy.contains('button', 'Anulează rezervarea').click();
    cy.contains(`Rezervarea pentru „${RESURSA}” a fost anulată.`).should(
      'be.visible',
    );
  });
});
