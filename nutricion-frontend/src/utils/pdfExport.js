import { Platform } from 'react-native';

const normalizeFileName = (value) =>
  (value || 'documento')
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/(^-|-$)+/g, '') || 'documento';

export async function exportSectionsToPdf({ fileName, title, sections = [] }) {
  if (Platform.OS !== 'web') {
    throw new Error('La descarga de PDF está disponible por ahora en web.');
  }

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
}
