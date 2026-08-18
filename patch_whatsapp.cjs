const fs = require('fs');

let code = fs.readFileSync('src/lib/whatsapp.ts', 'utf8');

const targetCalc = `  // Calculate days passed since last payment or join date
  let days = '0';
  const baseDateStr = customerData.lastPaymentDate || customerData.joinDate;
  if (baseDateStr) {
    const baseDate = new Date(baseDateStr);
    if (!isNaN(baseDate.getTime())) { 
       const msDiff = new Date().getTime() - baseDate.getTime();
       days = Math.floor(msDiff / (1000 * 60 * 60 * 24)).toString();
    }
  }`;

const replacementCalc = `  // Calculate days passed since last payment finish date
  let days = '0';
  const baseDateStr = customerData.lastPaymentDate || customerData.joinDate;
  if (baseDateStr) {
    const baseDate = new Date(baseDateStr);
    // Add validity days (default 31) to the base date to find out when it actually expired
    const validityDays = customerData.validityDays ? Number(customerData.validityDays) : 31;
    baseDate.setDate(baseDate.getDate() + validityDays);
    
    if (!isNaN(baseDate.getTime())) { 
       const msDiff = new Date().getTime() - baseDate.getTime();
       // Only show overdue days if it's actually overdue (positive number)
       if (msDiff > 0) {
         days = Math.floor(msDiff / (1000 * 60 * 60 * 24)).toString();
       }
    }
  }`;

code = code.replace(targetCalc, replacementCalc);
fs.writeFileSync('src/lib/whatsapp.ts', code);
console.log('patched');
