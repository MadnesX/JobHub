/**
 * Test automat cap-coadă (Playwright). Necesită API-ul pornit cu „npm run dev:memory” (server/)
 * și clientul pornit cu „npm run dev” (client/). RECORD=1 salvează și un video în e2e/video/.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://localhost:5173';
const PASSWORD = 'Parola123!';
const run = Date.now();
const title = `Inginer Full-Stack ${run}`;
const record = Boolean(process.env.RECORD);
const size = { width: 1280, height: 800 };

const browser = await chromium.launch({ slowMo: record ? 350 : 0 });
const context = await browser.newContext({ viewport: size, ...(record && { recordVideo: { dir: 'video', size } }) });
const page = await context.newPage();
page.on('dialog', (dialog) => dialog.accept());
const problems = [];
page.on('pageerror', (error) => problems.push(error.message));

const button = (name) => page.getByRole('button', { name });
const link = (name) => page.getByRole('link', { name });
const see = (text) => page.getByText(text).first().waitFor();
const step = (name) => console.log(`✓ ${name}`);
const shot = (name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });

async function login(email) {
  await link('Autentificare').click();
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Parolă').fill(PASSWORD);
  await button('Intră în cont').click();
  await button(/▾/).waitFor();
}
const logout = async () => {
  await button(/▾/).click();
  await button('Ieșire din cont').click();
  await link('Autentificare').waitFor();
  await page.goto(BASE);
};
async function register(role, email, name, companyName) {
  await link('Cont nou').click();
  await page.getByLabel('Tip de cont').selectOption(role);
  await page.getByLabel('Numele dumneavoastră').fill(name);
  if (companyName) await page.getByLabel('Numele companiei').fill(companyName);
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Parolă').fill(PASSWORD);
  await button('Creează contul').click();
  await button(/▾/).waitFor();
}

try {
  await page.goto(BASE);
  await see('Dezvoltator MERN Junior');
  await shot('01-lista');
  await button('Activează tema întunecată').click();
  await page.waitForTimeout(500);
  await shot('01b-intunecat');
  await button('Activează tema luminoasă').click();

  const companyEmail = `hr${run}@example.com`;
  const companyName = `Firma ${run}`;
  await register('company', companyEmail, 'Maria Recrutor', companyName);
  await see('așteaptă aprobarea');
  await link('Ofertă nouă').click();
  await page.getByLabel('Titlu').fill(title);
  await page.getByLabel('Descriere').fill('Construim o platformă web modernă cu React și Node.js.');
  await page.getByLabel('Oraș').fill('Brașov');
  await page.getByLabel('Salariu minim').fill('9000');
  await page.getByLabel('Salariu maxim').fill('7000');
  await page.getByLabel('Tehnologii').fill('React, Node.js, MongoDB');
  await page.getByLabel('Valabilă până la').fill(new Date(run + 60 * 86_400_000).toISOString().slice(0, 10));
  await button('Salvează').click();
  await see('Maximul trebuie să fie');
  await page.getByLabel('Salariu maxim').fill('12000');
  await button('Salvează').click();
  await see(title);
  await link('Oferte').first().click();
  await see('Dezvoltator MERN Junior');
  assert.equal(await page.getByText(title).count(), 0);
  step('oferta unei companii neaprobate nu este publică; salariul este validat');
  await logout();

  await login('admin@example.com');
  await page.locator('article', { hasText: companyName }).getByRole('button', { name: 'Aprobă' }).click();
  await page.locator('article', { hasText: companyName }).waitFor({ state: 'detached' });
  step('administratorul aprobă compania');
  await logout();

  await register('candidate', `candidat${run}@example.com`, 'Andrei Candidat');
  await link('Profilul meu').click();
  await page.getByLabel('Competențe').fill('React, MongoDB');
  await button('Salvează').click();
  await see('Profil salvat.');
  await link('Oferte').first().click();
  await page.getByLabel('Oraș').fill('brasov');
  await page.getByLabel('Tehnologii').fill('react');
  await page.getByRole('button', { name: 'Aplică filtrele' }).click();
  await link(title).first().click();
  await page.getByLabel('Telefon').fill('0712345678');
  await page.getByLabel('Mesaj').fill('Mi-ar plăcea să lucrez cu voi.');
  await page.getByLabel(/CV/).setInputFiles({
    name: 'cv-andrei.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF'),
  });
  await shot('02-aplicare');
  await button('Trimite candidatura').click();
  await see('Candidatura a fost trimisă');
  await page.reload();
  await page.getByLabel('Telefon').fill('0712345678');
  await page.getByLabel(/CV/).setInputFiles({
    name: 'cv-andrei.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF'),
  });
  await button('Trimite candidatura').click();
  await see('Ați aplicat deja la această ofertă.');
  step('căutare, aplicare cu CV și refuzul celei de-a doua candidaturi');
  await logout();

  await login(companyEmail);
  await link(/Candidaturi \(1\)/).click();
  await see('Potrivire: 67%');
  const [download] = await Promise.all([page.waitForEvent('download'), button('Descarcă CV').click()]);
  assert.equal(download.suggestedFilename(), 'cv-andrei.pdf');
  const column = (name) => page.getByRole('region', { name, exact: true });
  const handle = await button(/Mută candidatura/).boundingBox();
  const target = await column('Selecție').boundingBox();
  await page.mouse.move(handle.x + 10, handle.y + 10);
  await page.mouse.down();
  await page.mouse.move(target.x + target.width / 2, target.y + 150, { steps: 15 });
  await page.mouse.up();
  await column('Selecție').getByText('Andrei Candidat').waitFor();
  await button('→ Interviu').click();
  await column('Interviu').getByText('Andrei Candidat').waitFor();
  await shot('03-kanban');
  step('descărcare CV, drag-and-drop și butoane în Kanban');
  await link('Statistici').click();
  await see('Conversia pe etape');
  await shot('04-statistici');
  await link('Ofertele mele').click();
  await button('Închide').click();
  await button('Redeschide').waitFor();
  step('statistici și închiderea ofertei');
  await logout();

  await login(`candidat${run}@example.com`);
  await link('Candidaturile mele').click();
  await see('Interviu');
  await shot('05-candidat');
  await link(title).click();
  await see('Oferta nu mai primește candidaturi.');
  step('candidatul vede starea; oferta închisă nu mai primește candidaturi');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE);
  await see('Dezvoltator MERN Junior');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 0, `derulare orizontală pe mobil: ${overflow}px`);
  await shot('06-mobil');
  step('aspect fără derulare orizontală pe mobil');

  assert.deepEqual(problems, []);
  console.log('Toate scenariile au trecut.');
} finally {
  await context.close();
  await browser.close();
}
