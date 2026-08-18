const { generateWhatsAppMessage } = require('./src/lib/whatsapp.ts');

const msg = generateWhatsAppMessage("Hello {start_date} {end_date} {overdue_days}", {
  validityDays: 30
});
console.log(msg);
