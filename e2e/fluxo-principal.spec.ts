import { PROJECTS } from "../src/content/projects";
import { expect, test } from "@playwright/test";

test("visitante começa por um destaque, segue o próximo caminho, volta ao mapa e troca de idioma", async ({ page }, info) => {
  await page.goto("/pt/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Davi Ursulino");
  await expect(page.getByRole("heading", { name: "Quem sou eu" })).toBeAttached();

  // Comece por aqui: Podcut
  await page.locator("#caminhos").getByRole("link", { name: /Podcut/ }).click();
  await expect(page).toHaveURL(/projetos\/podcut\//);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Podcut");

  // Pipeline: uma etapa marcada como atual
  await expect(page.locator('[aria-current="step"]')).toHaveCount(1);

  // Próximo caminho leva a um projeto relacionado
  await page.getByRole("navigation", { name: /Próximo caminho/ }).getByRole("link", { name: /Editor Viral/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Editor Viral");

  // Troca de idioma mantém a página
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/projetos\/editor-viral\//);
  await expect(page.getByRole("heading", { name: "Problem" })).toBeVisible();

  // Voltar ao mapa devolve ao monumento do projeto
  await page.getByRole("link", { name: /Back to the map/ }).click();
  await expect(page).toHaveURL(/\/en\/#editor-viral/);

  await page.screenshot({ path: `test-results/prova-${info.project.name}.png`, fullPage: false });
});

test("todo projeto do índice abre sem erro", async ({ page }) => {
  await page.goto("/pt/#projetos");
  const links = await page.locator("#projetos a").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute("href")!));
  expect(links.length).toBe(PROJECTS.length);
  for (const l of links) {
    const r = await page.goto(l);
    expect(r?.status(), l).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("caderno liga conceito a projeto", async ({ page }) => {
  await page.goto("/en/caderno/");
  await page.locator("#moscow").getByRole("link", { name: "DoaNet" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("DoaNet");
});

test("mini-mapa leva a qualquer capítulo do voo", async ({ page }) => {
    await page.goto("/pt/");
  await page.getByRole("button", { name: /Você está em/ }).click();
  await page.getByRole("button", { name: /Congresso Nacional · Editor Viral/ }).click();
  await expect(page.locator("#editor-viral")).toBeInViewport();
  await expect(page.getByRole("button", { name: /Você está em/ })).toContainText("Congresso Nacional");
});
