// ============================================================================
// SECCIÓN DEL MENÚ: REPORTES Y EXPORTACIÓN / INVENTARIOS Y ALMACÉN
// PANTALLAS DEL FRONTEND: Generar y exportar reportes (/reportes) e Historial de movimientos (Kardex) (/kardex)
// BOTONES: "Exportar Excel (.xlsx)", "Exportar Excel", "Exportar PDF"
// ============================================================================
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const exportService = {
  // Exportación a Excel (.xlsx) (RF-29, RNF-18)
  exportToExcel(data: any[], fileName: string, sheetName: string = 'Reporte') {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, `${fileName}.xlsx`);
  },

  // Exportación a PDF con formato institucional "Autopartes El Javi" (RF-29, RNF-18)
  exportToPdf(title: string, headers: string[], rows: any[][], fileName: string, extraInfo: string = '') {
    const doc = new jsPDF();

    // Cabecera institucional
    doc.setFillColor(15, 23, 42); // slate dark
    doc.rect(0, 0, 210, 24, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('AUTOPARTES EL JAVI — TARIJA, BOLIVIA', 14, 15);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(title.toUpperCase(), 14, 34);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`Fecha y hora de emisión: ${new Date().toLocaleString()}`, 14, 40);

    if (extraInfo) {
      doc.text(extraInfo, 14, 46);
    }

    autoTable(doc, {
      startY: extraInfo ? 50 : 44,
      head: [headers],
      body: rows,
      theme: 'grid',
      headStyles: {
        fillColor: [2, 132, 199], // sky primary
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: 'bold',
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [30, 41, 59],
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      margin: { left: 14, right: 14 },
    });

    doc.save(`${fileName}.pdf`);
  },
};
