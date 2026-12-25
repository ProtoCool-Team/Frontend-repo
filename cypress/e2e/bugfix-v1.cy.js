// Lab 13: teste end-to-end pentru bug-urile reparate în versiunea 1.0.
// Fiecare test reproduce pașii din raportul de bug și verifică
// comportamentul corect după reparație.

const PAROLA = 'Parola123!';
const ANA = 'ana.popescu@univ.ro';
const MIHAI = 'mihai.ionescu@univ.ro'; // administratorul robotului KUKA
const SCOP = 'Test Cypress notificari';

// Sesiunea poate fi în localStorage sau sessionStorage („Ține-mă minte”),
// așa că le golim pe amândouă înainte de fiecare autentificare.
function login(email) {
  cy.visit('/');
  cy.clearLocalStorage();
  cy.clearAllSessionStorage();
  cy.visit('/');
  // La prima rulare Vite pregătește fișierele, deci așteptăm mai mult.
  cy.contains('h2', 'Autentificare', {timeout: 30000}).should('be.visible');
  cy.get('input[autocomplete="username"]').type(email);
  cy.get('input[autocomplete="current-password"]').type(PAROLA);
  cy.get('button.login-submit').click();
  cy.contains('h1', 'Catalog resurse', {timeout: 20000}).should('be.visible');
}

// O zi lucrătoare de peste 10 zile, în formatul inputului (YYYY-MM-DD).
function ziLucratoare() {
  const d = new Date();
  d.setDate(d.getDate() + 10);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Deschide clopoțelul și apasă pe prima notificare.
function deschidePrimaNotificare() {
  cy.get('button[aria-label^="Notificări"]').click();
  cy.get('[role="dialog"][aria-label="Notificări"]')
    .find('button.notif-item', {timeout: 15000})
    .first()
    .click();
}

describe('Versiunea 1.0 – bug-uri reparate', () => {
  it('Bug 1: săgețile din „Calendarul meu” mută și ziua din panou', () => {
    login(ANA);
    cy.visit('/#calendar');
    cy.contains('h1', 'Calendarul meu').should('be.visible');

    // Luna următoare: panoul arată ziua de 1, nu ziua de azi.
    cy.get('button[aria-label="Perioada următoare"]').click();
    cy.get('aside[aria-label="Ziua aleasă"]').should('contain', ', 1 ');

    // Înapoi la luna curentă: panoul revine la ziua de azi.
    cy.get('button[aria-label="Perioada anterioară"]').click();
    const azi = new Date().toLocaleDateString('ro-RO', {
      day: 'numeric',
      month: 'short',
    });
    cy.get('aside[aria-label="Ziua aleasă"]').should('contain', azi);
  });

  it('Bug 2: regulile resursei folosesc singularul și pluralul corect', () => {
    login(ANA);
    cy.contains('.card-title', 'Osciloscop')
      .parents('.card')
      .contains('button', 'Rezervă')
      .click();

    cy.get('.reserve-rules').within(() => {
      cy.contains('8 ore consecutive');
      cy.contains('30 de zile');
      cy.contains('2 ore');
      cy.contains('2 oră').should('not.exist');
    });
  });

  it('Bug 3: click pe o notificare duce la pagina potrivită', () => {
    // Pregătire: Ana trimite o cerere la robotul KUKA (necesită aprobare),
    // ca administratorul să primească notificarea „Cerere nouă”.
    login(ANA);
    cy.contains('.card-title', 'KUKA')
      .parents('.card')
      .contains('button', 'Rezervă')
      .click();
    cy.contains('label', 'Data').find('input').type(ziLucratoare());
    cy.contains('label', 'De la').find('select').select('10');
    cy.contains('label', 'Până la').find('select').select('12');
    cy.contains('label', 'Titlul lucrării').find('input').type(SCOP);
    cy.contains('button', 'Confirmă rezervarea').click();
    cy.contains('Cerere trimisă').should('be.visible');

    // Administratorul: „Cerere nouă” → „Cereri de aprobare”.
    login(MIHAI);
    deschidePrimaNotificare();
    cy.location('hash').should('eq', '#approvals');

    // Respinge cererea, ca Ana să primească notificarea „Respinsă”
    // (și intervalul rămâne liber pentru rulările următoare).
    cy.contains('tr', SCOP).contains('button', 'Respinge').click();
    cy.contains('label', 'Motivul respingerii')
      .find('textarea, input')
      .type('Test automat Cypress');
    cy.contains('button', 'Respinge cererea').click();
    cy.contains('tr', SCOP).should('not.exist');

    // O notificare deja citită se poate deschide din nou.
    cy.visit('/#catalog');
    deschidePrimaNotificare();
    cy.location('hash').should('eq', '#approvals');

    // Cercetătoarea: „Respinsă” → „Rezervările mele”.
    login(ANA);
    deschidePrimaNotificare();
    cy.location('hash').should('eq', '#reservations');
  });
});
