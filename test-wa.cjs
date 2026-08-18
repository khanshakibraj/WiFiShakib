const tsNode = require('tsx/cjs/api');
const { generateWhatsAppMessage } = require('./src/lib/whatsapp.ts');

const msg = generateWhatsAppMessage("Hello {start_date} {end_date} {overdue_days}", {
  lastPaymentDate: "2024-02-15",
  validityDays: 30
});
console.log(msg);
