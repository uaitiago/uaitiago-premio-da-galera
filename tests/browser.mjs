import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(4000);
    await page.goto("http://localhost:3000");
    const check = async () =>
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await check();
    assert.doesNotMatch(await page.locator("body").textContent(), /18\+/);
    await page.locator(".card").last().click();
    await page.waitForLoadState("networkidle");
    await check();
    assert.doesNotMatch(await page.locator("body").textContent(), /18\+/);
    await page.locator("input").first().fill("Teste");
    await page.locator("textarea").fill("Ana\nBia");
    await page.locator("input[type=datetime-local]").fill("2099-12-31T20:00");
    for (const [i, s] of ["Troféu", "Quem?", "Descrição"].entries())
      await page.locator("form input").nth(i).fill(s);
    await page.locator("form button").click();
    await page.getByText("Salvar rascunho").click();
    await page.getByText("Rascunho salvo neste navegador.").waitFor();
    await page.reload();
    await page.getByText("Carregar rascunho").click();
    assert.equal(await page.locator("textarea").inputValue(), "Ana\nBia");
    assert.ok(await page.locator("input[type=checkbox]").first().isChecked());
    console.log(width, "OK");
  }
} finally {
  await browser.close();
}
