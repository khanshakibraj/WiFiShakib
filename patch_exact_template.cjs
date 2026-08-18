const fs = require('fs');

const newTemplate = `Hello {name},
Phone: {phone}

This is a message from OPS WiFi.

📅 Service Start Date: {start_date}
📅 Service End Date: {end_date}
⏳ Overdue: {overdue_days} Days

📢 Payment Reminder
Your OPS WiFi subscription has been overdue.
Kindly renew your account as soon as possible, or we will disconnect the service.
Thank you`;

function patchFile(filepath, targetRegex, replacement) {
  let content = fs.readFileSync(filepath, 'utf8');
  content = content.replace(targetRegex, replacement);
  fs.writeFileSync(filepath, content);
}

// 1. Settings.tsx
const settingsRegex = /unpaid: \`[^\`]+\`/g;
const settingsReplacement = `unpaid: \`${newTemplate}\``;
patchFile('src/pages/Settings.tsx', settingsRegex, settingsReplacement);
const broadcastRegex = /broadcast: \`[^\`]+\`/g;
const broadcastReplacement = `broadcast: \`${newTemplate}\``;
patchFile('src/pages/Settings.tsx', broadcastRegex, broadcastReplacement);

// 2. useSettings.ts
patchFile('src/hooks/useSettings.ts', settingsRegex, settingsReplacement);
patchFile('src/hooks/useSettings.ts', broadcastRegex, broadcastReplacement);

// 3. Broadcast.tsx
const broadcastDefaultRegex = /const defaultTemplate = \`[^\`]+\`;/g;
const broadcastDefaultReplacement = `const defaultTemplate = \`${newTemplate}\`;`;
patchFile('src/pages/Broadcast.tsx', broadcastDefaultRegex, broadcastDefaultReplacement);

// 4. Update default validity from 31 to 30 in whatsapp.ts
let waCode = fs.readFileSync('src/lib/whatsapp.ts', 'utf8');
waCode = waCode.replace(/validityDays\) : 31/g, 'validityDays) : 30');
fs.writeFileSync('src/lib/whatsapp.ts', waCode);

// 5. Update hardcoded components
const components = ['src/pages/Customers.tsx', 'src/pages/PaymentDetails.tsx', 'src/pages/History.tsx'];

for (const comp of components) {
  let code = fs.readFileSync(comp, 'utf8');
  
  // Replace validity days 31 with 30
  code = code.replace(/validityDays\) : 31/g, 'validityDays) : 30');
  
  // Replace the template string ending
  code = code.replace(/Thank you\. 🙏/g, 'Thank you');
  
  fs.writeFileSync(comp, code);
}

console.log('patched exact template successfully');
