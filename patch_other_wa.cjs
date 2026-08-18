const fs = require('fs');

let customersCode = fs.readFileSync('src/pages/Customers.tsx', 'utf8');
const targetCust = "msg = `📢 Payment Reminder\\n👤 Name: ${c.customerName}\\n📅 Date: ${c.lastPaymentDate || '-'}\\nYour OPS WiFi subscription has been overdue for more than 30 days.\\nKindly make the payment as soon as possible.\\nThank you. 🙏`;";
const repCust = `      const baseDate = c.lastPaymentDate || c.joinDate;
      const valDays = c.validityDays ? Number(c.validityDays) : 31;
      let overdue = 0;
      let startStr = '-';
      let endStr = '-';
      if (baseDate) {
        const d = new Date(baseDate);
        if (!isNaN(d.getTime())) {
          const startFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
          startStr = startFormat.format(d);
          d.setDate(d.getDate() + valDays);
          endStr = startFormat.format(d);
          const msDiff = new Date().getTime() - d.getTime();
          if (msDiff > 0) overdue = Math.floor(msDiff / (1000 * 60 * 60 * 24));
        }
      }

      msg = \`Hello \${c.customerName},
Phone: \${c.phoneNumber || '-'}

This is a message from OPS WiFi.

📅 Service Start Date: \${startStr}
📅 Service End Date: \${endStr}
⏳ Overdue: \${overdue} Days

📢 Payment Reminder
Your OPS WiFi subscription has been overdue.
Kindly renew your account as soon as possible, or we will disconnect the service.
Thank you. 🙏\`;`;

customersCode = customersCode.replace(targetCust, repCust);
fs.writeFileSync('src/pages/Customers.tsx', customersCode);

let paymentDetailsCode = fs.readFileSync('src/pages/PaymentDetails.tsx', 'utf8');
const targetPay = "msg = `📢 Payment Reminder\\n👤 Name: ${payment.customerName}\\n📅 Date: ${payment.date}\\nYour OPS WiFi subscription has been overdue for more than 30 days.\\nKindly make the payment as soon as possible.\\nThank you. 🙏`;";
const repPay = `      const valDays = payment.validityDays ? Number(payment.validityDays) : 31;
      let overdue = 0;
      let startStr = '-';
      let endStr = '-';
      if (payment.date) {
        const d = new Date(payment.date);
        if (!isNaN(d.getTime())) {
          const startFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
          startStr = startFormat.format(d);
          d.setDate(d.getDate() + valDays);
          endStr = startFormat.format(d);
          const msDiff = new Date().getTime() - d.getTime();
          if (msDiff > 0) overdue = Math.floor(msDiff / (1000 * 60 * 60 * 24));
        }
      }

      msg = \`Hello \${payment.customerName},
Phone: \${payment.phoneNumber || '-'}

This is a message from OPS WiFi.

📅 Service Start Date: \${startStr}
📅 Service End Date: \${endStr}
⏳ Overdue: \${overdue} Days

📢 Payment Reminder
Your OPS WiFi subscription has been overdue.
Kindly renew your account as soon as possible, or we will disconnect the service.
Thank you. 🙏\`;`;

paymentDetailsCode = paymentDetailsCode.replace(targetPay, repPay);
fs.writeFileSync('src/pages/PaymentDetails.tsx', paymentDetailsCode);


let historyCode = fs.readFileSync('src/pages/History.tsx', 'utf8');
const targetHist = "msg = `📢 Payment Reminder\\n👤 Name: ${payment.customerName}\\n🏠 Room: ${payment.roomNumber}\\n📅 Date: ${payment.date}\\nAmount Due: QAR ${payment.amount}\\nKindly make the payment as soon as possible. Thank you! 🙏`;";
const repHist = `      const valDays = payment.validityDays ? Number(payment.validityDays) : 31;
      let overdue = 0;
      let startStr = '-';
      let endStr = '-';
      if (payment.date) {
        const d = new Date(payment.date);
        if (!isNaN(d.getTime())) {
          const startFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
          startStr = startFormat.format(d);
          d.setDate(d.getDate() + valDays);
          endStr = startFormat.format(d);
          const msDiff = new Date().getTime() - d.getTime();
          if (msDiff > 0) overdue = Math.floor(msDiff / (1000 * 60 * 60 * 24));
        }
      }

      msg = \`Hello \${payment.customerName},
Phone: \${payment.phoneNumber || '-'}

This is a message from OPS WiFi.

📅 Service Start Date: \${startStr}
📅 Service End Date: \${endStr}
⏳ Overdue: \${overdue} Days

📢 Payment Reminder
Your OPS WiFi subscription has been overdue.
Kindly renew your account as soon as possible, or we will disconnect the service.
Thank you. 🙏\`;`;

historyCode = historyCode.replace(targetHist, repHist);
fs.writeFileSync('src/pages/History.tsx', historyCode);
console.log('patched other WA successfully');
