import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency, formatDate } from './utils';

export const generateCustomerInvoice = (customer: any, payments: any[]) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  
  // Colors
  const primaryBlue = [11, 87, 208];
  
  // Header
  doc.setFillColor(11, 87, 208);
  doc.rect(0, 0, pageWidth, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('OPS WiFi', 14, 25);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Payment Invoice', 14, 32);
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('INVOICE', pageWidth - 14, 25, { align: 'right' });
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Date: ${formatDate(new Date().toISOString())}`, pageWidth - 14, 32, { align: 'right' });
  
  // Customer Details
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Customer Details:', 14, 55);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Name: ${customer.customerName}`, 14, 62);
  doc.text(`Phone: ${customer.phoneNumber}`, 14, 68);
  doc.text(`Room/OPT: ${customer.roomNumber}`, 14, 74);
  
  // Account Summary
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Account Summary:', pageWidth - 70, 55);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Total Paid: QAR ${customer.totalPaid || 0}`, pageWidth - 70, 62);
  doc.text(`Total Due: QAR ${customer.totalUnpaid || 0}`, pageWidth - 70, 68);
  
  // Transactions Table
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Payment History', 14, 90);
  
  const tableColumn = ["Date", "Txn ID", "Amount (QAR)", "Status"];
  const tableRows = payments.map(p => [
    p.date,
    p.transactionId || '-',
    p.amount.toString(),
    p.status.toUpperCase()
  ]);
  
  autoTable(doc, {
    head: [tableColumn],
    body: tableRows,
    startY: 95,
    styles: { fontSize: 9 },
    headStyles: { fillColor: primaryBlue as [number, number, number], textColor: [255, 255, 255] },
  });
  
  const finalY = (doc as any).lastAutoTable.finalY + 20;
  
  doc.setTextColor(11, 87, 208);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Thank you for choosing OPS WiFi!', pageWidth / 2, finalY, { align: 'center' });
  
  doc.save(`OPS_WiFi_Invoice_${customer.customerName.replace(/\s+/g, '_')}.pdf`);
};
