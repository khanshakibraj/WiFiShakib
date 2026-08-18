const fs = require('fs');
let code = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

if (!code.includes("import { generateWhatsAppMessage }")) {
  code = code.replace("import { useCustomers } from '../hooks/useData';", "import { useCustomers } from '../hooks/useData';\nimport { generateWhatsAppMessage } from '../lib/whatsapp';");
}

const newOpenWhatsApp = `
  const openWhatsApp = (c: any) => {
    let num = c.phoneNumber || '';
    if (!num.startsWith('974') && !num.startsWith('+')) {
      num = '974' + num;
    }
    num = num.replace(/\\D/g, '');
    
    let daysPassed = 0;
    if (c.lastPaymentDate) {
      const diffTime = Math.abs(new Date().getTime() - new Date(c.lastPaymentDate).getTime());
      daysPassed = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    }
    const validityDays = c.validityDays || 31;
    const isExpired = daysPassed > validityDays;
    const isUnpaid = c.paymentStatus === 'unpaid' || c.totalUnpaid > 0 || isExpired;
    
    let msg = '';
    if (isUnpaid) {
      const tpl = templates?.unpaid || \`Hello {name},\\nPhone: {phone}\\n\\nThis is a message from OPS WiFi.\\n📅 Service Start Date: {start_date}\\n📅 Service End Date: {end_date}\\n⏳ Overdue: {overdue_days} Days\\n\\n📢 Payment Reminder\\nYour OPS WiFi subscription has been overdue.\\nKindly renew your account as soon as possible, or we will disconnect the service.\\nThank you\`;
      msg = generateWhatsAppMessage(tpl, c);
    } else {
      const tpl = templates?.paid || \`🧾 *INVOICE DETAILS*\\nPayment Confirm \\nName: {name}\\nAmount: QAR {amount}\\nStatus: PAID \\nDate: {date} this month\\nRef: {ref}\\n\\nThank you!\`;
      msg = generateWhatsAppMessage(tpl, c);
    }
    window.open(\`https://wa.me/\${num}?text=\${encodeURIComponent(msg)}\`, '_blank');
  };
`;

code = code.replace(/const openWhatsApp = \(c: any\) => \{[\s\S]*?window\.open\([^)]+\);\s*\};/, newOpenWhatsApp.trim());

fs.writeFileSync('src/pages/Customers.tsx', code);
console.log('Patched Customers.tsx');
