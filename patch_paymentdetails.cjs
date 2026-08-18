const fs = require('fs');

let code = fs.readFileSync('src/pages/PaymentDetails.tsx', 'utf8');

const targetWA = `    if (payment.status === 'unpaid') {
      msg = \`📢 Payment Reminder\\n👤 Name: \${payment.customerName}\\n📅 Date: \${payment.date}\\nYour OPS WiFi subscription has been overdue for more than 30 days.\\nKindly make the payment as soon as possible.\\nThank you. 🙏\`;
    } else {
      msg = \`🧾 *INVOICE DETAILS*\\nPayment Confirm \\nName: \${payment.customerName}\\nAmount: \${formatCurrency(payment.amount)}\\nStatus: PAID \\nDate: \${payment.date} this months \\nRef: \${payment.transactionId || ''}\\n\\nThank you!\`;
    }`;

const replacementWA = `    if (payment.status === 'unpaid') {
      msg = \`📢 Payment Reminder\\n👤 Name: \${payment.customerName}\\n📅 Date: \${payment.date}\\nYour OPS WiFi subscription has been overdue for more than 30 days.\\nKindly make the payment as soon as possible.\\nThank you. 🙏\`;
    } else {
      const validityDays = payment.validityDays ? Number(payment.validityDays) : 31;
      const takingDate = new Date(payment.date);
      const finishDate = new Date(takingDate);
      finishDate.setDate(finishDate.getDate() + validityDays);
      const formattedFinishDate = finishDate.toISOString().split('T')[0];

      msg = \`🧾 *PAYMENT RECEIPT*\\n\\n\` +
        \`Hello \${payment.customerName},\\n\` +
        \`Thank you for your payment! 🙏\\n\\n\` +
        \`*Amount:* QAR \${Number(payment.amount).toFixed(2)}\\n\` +
        \`*Room/OPT:* \${payment.roomNumber || '-'}\\n\` +
        \`*Status:* \${payment.status.toUpperCase()}\\n\` +
        \`*Taking Date:* \${payment.date}\\n\` +
        \`*Finish Date:* \${formattedFinishDate}\\n\` +
        \`*Total Days:* \${validityDays} Days\\n\` +
        \`*Ref:* \${payment.transactionId || payment.id.substring(0, 8).toUpperCase()}\\n\\n\` +
        \`OPS WiFi\`;
    }`;

code = code.replace(targetWA, replacementWA);
fs.writeFileSync('src/pages/PaymentDetails.tsx', code);
console.log('patched PaymentDetails');
