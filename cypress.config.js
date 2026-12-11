import {defineConfig} from 'cypress';

// KAN-36: testele automate end-to-end (Cypress).
// Înainte de rulare: backend-ul pe portul 8000 și frontend-ul pe 5173.
export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    // Nu avem comenzi comune, deci nu folosim cypress/support/e2e.js.
    supportFile: false,
    viewportWidth: 1366,
    viewportHeight: 800,
    // Pagina de rezervare încarcă orarul și rezervările de la backend.
    defaultCommandTimeout: 8000,
  },
});