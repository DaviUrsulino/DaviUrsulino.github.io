import { defineConfig } from "@playwright/test";

/** Testa o build estático (out/), igual ao que vai para produção. Rode `npm run build` antes. */
export default defineConfig({
  testDir: "e2e",
  // A cena 3D roda em GL por software no navegador de teste: dá folga para a navegação.
  expect: { timeout: 15_000 },
  timeout: 60_000,
  use: { baseURL: "http://localhost:4173", screenshot: "only-on-failure" },
  webServer: { command: "python3 -m http.server 4173 -d out", port: 4173, reuseExistingServer: true },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, isMobile: true } },
  ],
});
