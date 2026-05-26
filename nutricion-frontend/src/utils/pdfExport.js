import { Platform } from 'react-native';

const normalizeFileName = (value) =>
  (value || 'documento')
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/(^-|-$)+/g, '') || 'documento';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const buildPdfHtml = ({ title, sections }) => {
  const sectionsHtml = (sections || [])
    .filter(Boolean)
    .map((section) => {
      const heading = escapeHtml(section.heading || 'Sección');
      const body = escapeHtml(section.body || '-').replace(/\n/g, '<br/>');
      return `
        <section class="section">
          <h2>${heading}</h2>
          <p>${body}</p>
        </section>
      `;
    })
    .join('');

  return `
    <!doctype html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${escapeHtml(title || 'Documento')}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            margin: 28px;
            color: #0f172a;
          }
          h1 {
            font-size: 22px;
            margin: 0 0 6px 0;
          }
          .meta {
            color: #64748b;
            font-size: 12px;
            margin-bottom: 18px;
          }
          .section {
            margin-bottom: 14px;
            break-inside: avoid;
          }
          .section h2 {
            font-size: 15px;
            margin: 0 0 6px 0;
            color: #0b3b66;
          }
          .section p {
            margin: 0;
            font-size: 13px;
            line-height: 1.5;
            white-space: normal;
            word-break: break-word;
          }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(title || 'Documento')}</h1>
        <div class="meta">Generado: ${escapeHtml(new Date().toLocaleString())}</div>
        ${sectionsHtml}
      </body>
    </html>
  `;
};

export async function exportSectionsToPdf({ fileName, title, sections = [] }) {
  if (Platform.OS === 'web') {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 40;
    const contentWidth = pageWidth - margin * 2;
    let y = margin;

    const ensureSpace = (needed = 20) => {
      if (y + needed > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
    };

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(title || 'Documento', margin, y);
    y += 26;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generado: ${new Date().toLocaleString()}`, margin, y);
    y += 20;

    sections.forEach((section) => {
      if (!section) return;
      ensureSpace(24);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(section.heading || 'Sección', margin, y);
      y += 16;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      const body = section.body || '-';
      const lines = doc.splitTextToSize(body, contentWidth);
      lines.forEach((line) => {
        ensureSpace(15);
        doc.text(line, margin, y);
        y += 15;
      });
      y += 8;
    });

    doc.save(`${normalizeFileName(fileName)}.pdf`);
    return;
  }

  const html = buildPdfHtml({ title, sections });
  const Print = await import('expo-print');
  const Sharing = await import('expo-sharing');
  const result = await Print.printToFileAsync({ html });
  const isShareAvailable = await Sharing.isAvailableAsync();

  if (isShareAvailable) {
    await Sharing.shareAsync(result.uri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
      dialogTitle: `Exportar ${title || 'PDF'}`,
    });
    return;
  }

  await Print.printAsync({ html });
}
