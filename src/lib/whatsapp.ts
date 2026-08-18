export function generateWhatsAppMessage(template: string, customerData: any) {
  let msg = template;
  const joinDate = customerData.lastPaymentDate || customerData.joinDate || '-';
  const amount = (customerData.lastPaymentAmount || 0).toFixed(2);
  const ref = customerData.lastTransactionRef || '-';
  const name = customerData.customerName || '-';
  const phone = customerData.phoneNumber || '-';
  
  let overdueDays = '0';
  let formattedStartDate = '-';
  let formattedEndDate = '-';

  const baseDateStr = customerData.lastPaymentDate || customerData.joinDate;
  
  if (baseDateStr) {
    const baseDate = new Date(baseDateStr);
    
    if (!isNaN(baseDate.getTime())) { 
       const validityDays = customerData.validityDays ? Number(customerData.validityDays) : 30;
       const endDate = new Date(baseDate.getTime());
       endDate.setDate(endDate.getDate() + validityDays);
       
       const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
       formattedStartDate = dateFormatter.format(baseDate);
       formattedEndDate = dateFormatter.format(endDate);
       
       const msDiff = new Date().getTime() - endDate.getTime();
       if (msDiff > 0) {
         overdueDays = Math.floor(msDiff / (1000 * 60 * 60 * 24)).toString();
       } else {
         overdueDays = '0';
       }
    }
  }

  msg = msg.replace(/{name}/g, name);
  msg = msg.replace(/{phone}/g, phone);
  msg = msg.replace(/{date}/g, joinDate);
  msg = msg.replace(/{amount}/g, amount);
  msg = msg.replace(/{ref}/g, ref);
  msg = msg.replace(/{days}/g, overdueDays);
  
  msg = msg.replace(/{start_date}/g, formattedStartDate);
  msg = msg.replace(/{end_date}/g, formattedEndDate);
  msg = msg.replace(/{overdue_days}/g, overdueDays);

  return msg;
}
