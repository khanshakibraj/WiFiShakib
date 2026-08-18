const fs = require('fs');
let code = fs.readFileSync('src/pages/Broadcast.tsx', 'utf8');

const target = 'const defaultTemplate = "Hello {name},\\n\\nThis is a friendly reminder that your WiFi subscription payment of QAR {unpaid} for Room {room} is due.\\n\\nPlease clear the due amount at your earliest convenience to avoid service interruption.\\n\\nThank you!";';
const newDefault = 'const defaultTemplate = "Hello {name},\\nThis is a message from OPS WiFi.\\n\\nConnection Date: {date}\\n\\n📢 Payment Reminder\\nYour OPS WiFi subscription has been overdue for more than {days} days.\\nKindly renew your account as soon as possible, or we will disconnect the service.\\n\\nThank you.";';

code = code.replace(target, newDefault);
fs.writeFileSync('src/pages/Broadcast.tsx', code);
console.log('patched broadcast default template');
