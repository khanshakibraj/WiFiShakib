const fs = require('fs');
let code = fs.readFileSync('src/hooks/useSettings.ts', 'utf8');

const targetBroadcast = 'broadcast: `Hello {name},\\nThis is a message from OPS WiFi.\\nThank you.`';
const newBroadcast = 'broadcast: `Hello {name},\\nThis is a message from OPS WiFi.\\n\\nConnection Date: {date}\\n\\n📢 Payment Reminder\\nYour OPS WiFi subscription has been overdue for more than {days} days.\\nKindly renew your account as soon as possible, or we will disconnect the service.\\n\\nThank you.`';

const targetUnpaid = 'unpaid: `📢 Payment Reminder\\n👤 Name: {name}\\n📅 Date: {date}\\nYour OPS WiFi subscription has been overdue. Kindly make the payment as soon as possible.\\nThank you. 🙏`';
const newUnpaid = 'unpaid: `📢 Payment Reminder\\n👤 Name: {name}\\n📅 Connection Date: {date}\\n\\nYour OPS WiFi subscription has been overdue for more than {days} days.\\nPlease renew your account as soon as possible, or we will disconnect the service.\\n\\nThank you. 🙏`';

code = code.replace(targetBroadcast, newBroadcast);
code = code.replace(targetUnpaid, newUnpaid);

fs.writeFileSync('src/hooks/useSettings.ts', code);
console.log('patched useSettings default templates');
