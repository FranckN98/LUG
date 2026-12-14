import { unzipSync } from 'fflate';

export interface NewsletterExcelSheet {
  headers: string[];
  rows: string[][];
}

const RELATIONSHIPS_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

function parseXml(xml: string, label: string): Document {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror')) {
    throw new Error(`Le fichier Excel contient un XML invalide (${label}).`);
  }
  return document;
}

function decodeXmlFile(files: Record<string, Uint8Array>, path: string, label: string): Document {
  const bytes = files[path];
  if (!bytes) throw new Error(`Le classeur Excel ne contient pas ${label}.`);
  return parseXml(new TextDecoder().decode(bytes), label);
}

function resolveWorkbookPath(target: string): string {
  const parts: string[] = [];
  for (const part of (target.startsWith('/') ? target.slice(1) : `xl/${target}`).split('/')) {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
  }
  return parts.join('/');
}

function columnIndex(reference: string): number {
  const letters = reference.match(/^[A-Z]+/i)?.[0]?.toUpperCase();
  if (!letters) return -1;
  return Array.from(letters).reduce((index, letter) => index * 26 + letter.charCodeAt(0) - 64, 0) - 1;
}

function allText(element: Element): string {
  return Array.from(element.getElementsByTagNameNS('*', 't'))
    .map((node) => node.textContent ?? '')
    .join('');
}

export function parseNewsletterExcel(buffer: ArrayBuffer): NewsletterExcelSheet {
  const files = unzipSync(new Uint8Array(buffer));
  const workbook = decodeXmlFile(files, 'xl/workbook.xml', 'les métadonnées du classeur');
  const relationships = decodeXmlFile(files, 'xl/_rels/workbook.xml.rels', 'les relations du classeur');
  const firstSheet = workbook.getElementsByTagNameNS('*', 'sheet').item(0);
  if (!firstSheet) throw new Error('Aucune feuille trouvée dans le classeur Excel.');

  const relationshipId = firstSheet.getAttributeNS(RELATIONSHIPS_NS, 'id');
  const relationship = Array.from(relationships.getElementsByTagNameNS('*', 'Relationship'))
    .find((item) => item.getAttribute('Id') === relationshipId);
  const target = relationship?.getAttribute('Target');
  if (!target) throw new Error('Impossible de localiser la première feuille du classeur.');
  const sheetPath = resolveWorkbookPath(target);
  const sheet = decodeXmlFile(files, sheetPath, 'la première feuille');

  const sharedStrings = files['xl/sharedStrings.xml']
    ? Array.from(parseXml(new TextDecoder().decode(files['xl/sharedStrings.xml']), 'les chaînes partagées')
      .getElementsByTagNameNS('*', 'si'))
      .map(allText)
    : [];

  const matrix = Array.from(sheet.getElementsByTagNameNS('*', 'row')).map((row) => {
    const values: string[] = [];
    for (const cell of Array.from(row.getElementsByTagNameNS('*', 'c'))) {
      const index = columnIndex(cell.getAttribute('r') ?? '');
      if (index < 0) continue;
      const type = cell.getAttribute('t');
      let value = '';
      if (type === 'inlineStr') {
        value = allText(cell);
      } else {
        const raw = cell.getElementsByTagNameNS('*', 'v').item(0)?.textContent ?? '';
        value = type === 's' ? (sharedStrings[Number(raw)] ?? '') : raw;
      }
      values[index] = value.trim();
    }
    return values;
  });

  const headerIndex = matrix.findIndex((row) => row.some((value) => /e[\s-]?mail|email/i.test(value)));
  if (headerIndex < 0) throw new Error('Aucune colonne e-mail détectée dans la première feuille.');
  const headers = matrix[headerIndex].map((value, index) => value || `Colonne ${index + 1}`);
  const rows = matrix.slice(headerIndex + 1).filter((row) => row.some((value) => value?.trim()));
  return { headers, rows };
}

export function isEmailHeader(header: string): boolean {
  return /e[\s-]?mail|email/i.test(header);
}

export function isValidNewsletterEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
