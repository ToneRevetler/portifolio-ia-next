import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, access } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const profile = JSON.parse(await read('components/chat/curriculo.json'));
const projects = JSON.parse(await read('content/projects.json'));
const experience = await read('components/Accordion/AccordionItems/AccordionItems.tsx');

// Professional dates confirmed on 2026-10-20.
// Download file: user's classic-design PDF received on 2026-10-22, copied unchanged.
// Change the fingerprint deliberately with the next resume revision.
const periods = ['09/2025 - 09/2026', '11/2023 - 09/2025', '04/2023 - 11/2023', '06/2022 - 04/2023'];
for (const period of periods) {
  assert.ok(experience.includes(`date="${period}"`), `Missing visible period: ${period}`);
  assert.ok(profile.experiencia.some(item => item.includes(period)), `Missing assistant period: ${period}`);
}
for (const outdated of ['10/2023 - 09/2025', '04/2023 - 10/2023', '05/2022 - 04/2023']) {
  assert.ok(!experience.includes(outdated) && !JSON.stringify(profile).includes(outdated));
}
assert.ok(experience.includes('Desenvolvedor Web Pleno'));
assert.ok(experience.includes('Iniciei na Ecoflame Garden'));

const header = await read('components/Header.tsx');
assert.match(header, /href="https:\/\/wa\.me\/5519981135074"\s+target="_blank"\s+rel="noopener noreferrer"/);
assert.ok(header.includes('Vamos conversar pelo WhatsApp (abre em nova aba)'));
const whatsappContact = profile.contatos.find(contact => contact.startsWith('WhatsApp: '));
assert.ok(whatsappContact, 'Missing assistant WhatsApp contact');
assert.ok(header.includes(`href="${whatsappContact.slice('WhatsApp: '.length)}"`));
const about = await read('components/AboutMe.tsx');
const hero = await read('components/initial/InitalContent.tsx');
assert.ok(about.includes(profile.localizacao));
assert.ok(hero.includes('Disponível para oportunidades'));
assert.ok(profile.disponibilidade.includes('Disponível para oportunidades'));
assert.ok(profile.limites.some(limit => limit.includes('fora do currículo em PDF atual')));
assert.ok(projects.some(project => project.title === 'Casa Sol Outdoor' && project.category.includes('Freelance')));

for (const component of ['components/initial/InitalContent.tsx', 'components/ContactSection.tsx']) {
  const source = await read(component);
  assert.match(source, /href="\/curriculo-tone-revetler\.pdf"\s+download="Curriculo-Tone-Revetler\.pdf"/);
  assert.ok(source.includes('Baixar currículo (PDF)'));
}
const pdf = await readFile(new URL('../public/curriculo-tone-revetler.pdf', import.meta.url));
assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
assert.equal(createHash('sha256').update(pdf).digest('hex'), '8f06f54f9d21bfd8f9c5f640bdd3026eaa20d35e82de7e46856a8805dcb1528f');
for (const project of projects) {
  for (const asset of [project.imageUrl, project.mobileImageUrl].filter(Boolean)) {
    assert.ok(asset.startsWith('/images/'));
    await access(new URL(`../public${asset}`, import.meta.url));
  }
}
console.log('Portfolio checks passed: resume integrity, two downloads, dates, role and project assets.');
