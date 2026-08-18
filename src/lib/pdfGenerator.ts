import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency, formatDate } from './utils';

interface PaymentData {
  customerName: string;
  roomNumber: string;
  amount: number;
  status: string;
  date: string;
  time: string;
  transactionId?: string;
  phoneNumber?: string;
}

export const generatePDFReport = (payments: PaymentData[], title: string = 'PAYMENT HISTORY REPORT') => {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;

  // Colors
  const primaryBlue = [11, 87, 208];
  const textDark = [31, 41, 55];
  const textMuted = [107, 114, 128];
  const bgLight = [249, 250, 251];

  const totalPayment = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalPaid = payments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
  const totalUnpaid = payments.filter(p => p.status === 'unpaid').reduce((sum, p) => sum + p.amount, 0);
  
  const currentDate = new Date();
  const dateStr = formatDate(currentDate.toISOString());
  const timeStr = currentDate.toTimeString().split(' ')[0];

  // --- Top Decorative Header ---
  doc.setFillColor(11, 87, 208); // Blue
  doc.rect(0, 0, pageWidth, 6, 'F');
  doc.setFillColor(28, 100, 242); // Lighter blue triangle/shape effect
  doc.triangle(pageWidth - 60, 0, pageWidth, 0, pageWidth, 20, 'F');

  // --- Header Area ---
  // Icon box
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.5);
  doc.roundedRect(14, 12, 16, 16, 3, 3, 'S');
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(14);
  doc.text('$', 20, 22);

  // Title & Subtitle
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 35, 19);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.text('All Transactions Overview', 35, 25);

  // Date/Time Area (Right)
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.setFontSize(9);
  doc.text('Report Date', pageWidth - 14, 17, { align: 'right' });
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(dateStr, pageWidth - 14, 22, { align: 'right' });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(timeStr, pageWidth - 14, 27, { align: 'right' });

  // --- Summary Overview Section ---
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('SUMMARY OVERVIEW', 14, 40);

  const cardWidth = (pageWidth - 28 - (3 * 5)) / 4; // 4 cards, 5mm gap
  const cardY = 45;
  const cardHeight = 35;

  const cards = [
    { title: 'TOTAL RECORDS', value: payments.length.toString(), sub: 'Records Found', color: [11, 87, 208], bg: [239, 246, 255] },
    { title: 'TOTAL PAYMENT', value: totalPayment.toString(), sub: 'All Transactions', color: [22, 163, 74], bg: [240, 253, 244] },
    { title: 'TOTAL PAID', value: totalPaid.toString(), sub: 'Paid Amount', color: [29, 78, 216], bg: [239, 246, 255] },
    { title: 'TOTAL UNPAID', value: totalUnpaid.toString(), sub: 'Unpaid Amount', color: [220, 38, 38], bg: [254, 242, 242] }
  ];

  cards.forEach((card, index) => {
    const x = 14 + index * (cardWidth + 5);
    // Draw card bg
    doc.setFillColor(card.bg[0], card.bg[1], card.bg[2]);
    doc.setDrawColor(card.color[0], card.color[1], card.color[2]);
    doc.setLineWidth(0.2);
    doc.roundedRect(x, cardY, cardWidth, cardHeight, 3, 3, 'FD');

    // Content
    const midX = x + cardWidth / 2;
    doc.setTextColor(card.color[0], card.color[1], card.color[2]);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text(card.title, midX, cardY + 12, { align: 'center' });
    
    doc.setFontSize(14);
    // Assuming QAR prefix or just value
    doc.text(index > 0 ? `QAR ${card.value}` : card.value, midX, cardY + 22, { align: 'center' });

    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text(card.sub, midX, cardY + 30, { align: 'center' });
  });

  // --- Transaction List Section ---
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  const tableStartY = cardY + cardHeight + 15;
  doc.text('TRANSACTION LIST', 14, tableStartY);

  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('All amounts in QAR', pageWidth - 14, tableStartY, { align: 'right' });

  const tableColumn = ["No.", "Room", "Customer", "Phone", "Amount (QAR)", "Status", "Date", "Time", "Txn ID"];
  const tableRows = payments.map((p, i) => [
    (i + 1).toString(),
    p.roomNumber,
    p.customerName,
    p.phoneNumber || '-',
    p.amount.toString(),
    p.status.toUpperCase(),
    p.date,
    p.time,
    p.transactionId || '-'
  ]);

  autoTable(doc, {
    head: [tableColumn],
    body: tableRows,
    startY: tableStartY + 4,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: primaryBlue as [number, number, number], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: bgLight as [number, number, number] },
    margin: { left: 14, right: 14 },
    didDrawCell: function(data) {
      if (data.section === 'body' && data.column.index === 4) {
        // Custom styling for status pill could go here, but complex in autotable. 
        // We'll rely on text color instead to keep it simple.
      }
    },
    willDrawCell: function(data) {
      if (data.section === 'body' && data.column.index === 4) {
        if (data.cell.raw === 'PAID') {
          doc.setTextColor(22, 163, 74);
        } else {
          doc.setTextColor(220, 38, 38);
        }
      }
    }
  });

  const finalY = (doc as any).lastAutoTable.finalY + 15;

  // --- Bottom Summary Boxes ---
  if (finalY + 30 < pageHeight - 30) {
    doc.setDrawColor(229, 231, 235);
    doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
    doc.roundedRect(14, finalY, pageWidth - 28, 25, 3, 3, 'FD');

    // Total Payment
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.setFontSize(8);
    doc.text('TOTAL PAYMENT', 30, finalY + 10);
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`QAR ${totalPayment}`, 30, finalY + 18);

    // Total Paid
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('TOTAL PAID', 85, finalY + 10);
    doc.setTextColor(22, 163, 74);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`QAR ${totalPaid}`, 85, finalY + 18);

    // Total Unpaid
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('TOTAL UNPAID', 140, finalY + 10);
    doc.setTextColor(220, 38, 38);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`QAR ${totalUnpaid}`, 140, finalY + 18);
  }

  // --- Report Note ---
  const noteY = pageHeight - 45;
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Report Note', 14, noteY);
  
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('This is a system generated report and does not require any signature.', 14, noteY + 6);
  doc.text('Thank you!', 14, noteY + 11);

  // Signature line
  doc.setDrawColor(156, 163, 175);
  doc.setLineWidth(0.5);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(pageWidth - 60, noteY + 6, pageWidth - 14, noteY + 6);
  doc.setLineDashPattern([], 0);
  
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(8);
  doc.text('Authorized Signature', pageWidth - 37, noteY + 11, { align: 'center' });
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.text('Administrator', pageWidth - 37, noteY + 16, { align: 'center' });

  // --- Footer Strip ---
  doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.rect(0, pageHeight - 10, pageWidth, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.text(`Generated on: ${dateStr} ${timeStr}`, 14, pageHeight - 4);
  
  // Page number
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setTextColor(255, 255, 255);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 4, { align: 'right' });
  }

  doc.save(`${title.replace(/\s+/g, '_')}_${dateStr}.pdf`);
};
