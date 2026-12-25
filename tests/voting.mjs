import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
try {
  const origin = process.env.TEST_ORIGIN || "http://localhost:3000";
  const page = await browser.newPage({ viewport: { width: 375, height: 810 } });
  page.setDefaultTimeout(12000);
  await page.goto(origin + "/criar?modo=2", { waitUntil: "networkidle" });
  await page.locator("input").first().fill("Teste de votação");
  await page.locator("textarea").fill("Ana\nBia");
  await page.locator("input[type=datetime-local]").fill("2099-01-01T12:00");
  page.on("dialog", (d) => d.accept());
  await page.getByText("Abrir votação", { exact: true }).click();
  await page.getByText("Votação aberta!").waitFor();
  const links = await page
    .locator("section a")
    .evaluateAll((nodes) => nodes.map((a) => a.href));
  assert.equal(links.length, 2);
  async function open(link, slot) {
    const p = await browser.newPage({ viewport: { width: 320, height: 800 } });
    p.setDefaultTimeout(15000);
    await p.goto(link);
    if (slot) {
      await p.getByLabel("Quem é você?").selectOption(String(slot));
      for (const input of await p.locator("input").all())
        await input.fill("23456" + slot);
      await p.getByText("Entrar na votação").click();
    }
    await p.locator("section").first().waitFor();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    return p;
  }
  const ana = await open(links[1], 1);
  const card = ana.locator("section").first();
  await card.getByText("Ana (você)").click();
  await card.getByText("Ana (você) ✓").waitFor();
  const saved = card.locator("[aria-pressed=true]");
  const colors = await saved.evaluate((el) => [
    getComputedStyle(el).color,
    getComputedStyle(el).backgroundColor,
    getComputedStyle(el).webkitTextFillColor,
  ]);
  assert.deepEqual(colors, [
    "rgb(21, 16, 36)",
    "rgb(249, 206, 114)",
    "rgb(21, 16, 36)",
  ]);
  const save = ana.getByRole("button", { name: "Salvar", exact: true });
  assert.equal(await save.count(), 2);
  await save.first().click();
  await ana.getByText("Respostas salvas!").first().waitFor();
  await ana.reload();
  await card.getByText("Ana (você) ✓").waitFor();
  const bia = await open(links[1], 2);
  assert.equal(await bia.locator("[aria-pressed=true]").count(), 0);
  await card.getByText("Bia").click();
  await card.getByText("Bia ✓").waitFor();
  await card.getByText("Pular").click();
  await ana.getByText("Categoria pulada.").first().waitFor();
  assert.match(await saved.innerText(), /Pular/);
  await save.last().click();
  await ana.getByText("Respostas salvas!").first().waitFor();
  await ana.reload();
  await card.getByText(/Pular/).and(saved).waitFor();
  const returning = await open(links[1], 1);
  await returning
    .locator("button[aria-pressed=true]")
    .filter({ hasText: "Pular" })
    .waitFor();
  await returning.close();
  const panel = await open(links[0]);
  assert.equal(await panel.locator("section button").count(), 0);
  assert.equal(await ana.getByText("Encerrar votação agora").count(), 0);
  await card.getByText("Ana (você)").click();
  await card.getByText("Ana (você) ✓").waitFor();
  for (const [voter, name] of [
    [ana, "Ana"],
    [bia, "Bia"],
  ]) {
    const third = voter.locator("section").nth(2);
    await third.getByText(name + " (você)").click();
    await third.getByText(name + " (você) ✓").waitFor();
  }
  const close = panel.getByText("Encerrar votação agora");
  panel.once("dialog", (d) => d.dismiss());
  await close.click();
  assert.ok(await close.isVisible());
  panel.once("dialog", (d) => d.accept());
  await close.click();
  await panel.getByText("Revelar resultado").waitFor();
  const finished = await open(links[1]);
  await finished.getByText("Revelar resultado").waitFor();
  assert.equal(await finished.getByText("Excluir premiação").count(), 0);
  await finished.close();
  assert.equal(await panel.getByText("Ana", { exact: true }).count(), 0);
  await panel.getByText("Revelar resultado").click();
  await panel.getByText("Ana", { exact: true }).waitFor();
  const [download] = await Promise.all([
    panel.waitForEvent("download"),
    panel.getByText("Baixar card").click(),
  ]);
  const { readFile } = await import("node:fs/promises");
  const png = await readFile(await download.path());
  assert.equal(png.readUInt32BE(16), 1080);
  assert.equal(png.readUInt32BE(20), 1350);
  await panel.getByText("Próximo troféu").click();
  await panel.getByText("Revelar resultado").click();
  await panel.getByText("Sem votos", { exact: true }).waitFor();
  assert.equal(await panel.getByText("Baixar card").count(), 0);
  await panel.getByText("Próximo troféu").click();
  await panel.evaluate(() => {
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", {
      value: async ({ files }) => {
        window.shared = files[0].type;
      },
    });
  });
  await panel.getByText("Revelar resultado").click();
  await panel.getByText("Ana e Bia", { exact: true }).waitFor();
  const firstUrl = await panel.getByText("Baixar card").getAttribute("href");
  await panel.getByLabel("Card de").selectOption({ label: "Bia" });
  await panel.getByText("Compartilhar", { exact: true }).click();
  assert.notEqual(
    await panel.getByText("Baixar card").getAttribute("href"),
    firstUrl,
  );
  assert.equal(await panel.evaluate(() => window.shared), "image/png");
  assert.ok(
    await panel.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await panel.getByText("Ver todos").click();
  await panel.getByText("Ana • 1 voto").waitFor();
  await bia
    .getByRole("button", { name: "Salvar", exact: true })
    .first()
    .click();
  await bia.getByText("Ver todos").click();
  await bia.getByText("Ana • 1 voto").waitFor();
  assert.equal(await bia.locator("section button[aria-pressed]").count(), 0);
  panel.on("dialog", (d) => d.accept());
  await panel.getByText("Excluir premiação").click();
  await panel.getByText("Premiação excluída.").waitFor();
  await bia.reload();
  await bia.getByText(/Convite inválido/).waitFor();
  console.log(
    "Autovoto, isolamento, troca, pulo, encerramento antecipado e exclusão OK",
  );
} finally {
  await browser.close();
}
