import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const outputDirectory = 'public';
await mkdir(outputDirectory, { recursive: true });
await Promise.all(['assets', 'external', 'robots.txt', 'sitemap.xml'].map((entry) =>
  cp(entry, join(outputDirectory, entry), { recursive: true })));

const brandName = 'Klozdesk Africa';
const pages = [
  'index.html',
  'about/index.html',
  'contact/index.html',
  'legal/privacy-policy/index.html',
  'legal/terms-of-service/index.html',
  'pricing/index.html',
  'product/index.html',
  'whatsapp-sales-follow-up/index.html',
];

const brandWordmark = /(<img\b[^>]*\bsrc="\/assets\/brand\/klozdesk-logo\.svg"[^>]*)(\/?>)/g;
const renameBrand = (html) => html
  .replace(/\bKlozdesk Nigeria\b/g, brandName)
  .replace(/(?<!"legalName":")\bKlozdesk\b(?! Africa\b|\.com\b)/g, brandName);

for (const page of pages) {
  const source = await readFile(page, 'utf8');
  // Legal policy text can identify a contracting party. Update the public navigation and head only.
  const [head, ...bodyParts] = source.split('</head>');
  if (bodyParts.length !== 1) throw new Error(`Missing page head in ${page}`);
  const [body] = bodyParts;
  const brandedBody = page.startsWith('legal/')
    ? body.replace(/<header\b[\s\S]*?<\/header>/, renameBrand)
        .replace(/© 2026 Klozdesk\./g, '© 2026 Klozdesk Africa.')
    : renameBrand(body);

  const wordmarkText = '<span aria-hidden="true" style="color:inherit;font-size:13px;font-weight:700;white-space:nowrap">Africa</span>';
  const updatedBody = brandedBody.replace(brandWordmark, (image) => {
    const decorativeImage = image.replace(/\balt="[^"]*"/, 'alt=""');
    return `<span style="display:inline-flex;align-items:center;gap:5px">${decorativeImage}${wordmarkText}</span>`;
  });

  const outputPage = join(outputDirectory, page);
  await mkdir(dirname(outputPage), { recursive: true });
  await writeFile(outputPage, `${renameBrand(head)}</head>${updatedBody}`);
}
