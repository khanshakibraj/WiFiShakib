const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

// The Recent Transactions Table (Big Table)
const tableRegex = /\s*\{\/\* Recent Transactions Table \*\/\}[\s\S]*?(?=<\/div>\s*\{\/\* Right Sidebar \*\/})/m;
const tableMatch = code.match(tableRegex);
if (!tableMatch) {
  console.log("Could not find table");
  process.exit(1);
}
const tableCode = tableMatch[0];

// The Recent Payments Mini List
const miniListRegex = /\s*\{\/\* Recent Payments Mini List \*\/\}[\s\S]*?(?=\s*<\/div>\s*<\/div>\s*\{editPayment)/m;
const miniListMatch = code.match(miniListRegex);
if (!miniListMatch) {
  console.log("Could not find mini list");
  process.exit(1);
}
const miniListCode = miniListMatch[0];

console.log("Table length:", tableCode.length);
console.log("Mini list length:", miniListCode.length);

// Now let's do the swap. 
// Replace tableCode with miniListCode
code = code.replace(tableCode, miniListCode);
// Replace miniListCode with tableCode (note: miniListCode was already replaced above? No, they are separate strings)
// To do this safely, we will use placeholders.

let newCode = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');
newCode = newCode.replace(tableCode, '%%TABLE_PLACEHOLDER%%');
newCode = newCode.replace(miniListCode, '%%MINI_LIST_PLACEHOLDER%%');

newCode = newCode.replace('%%TABLE_PLACEHOLDER%%', miniListCode);
newCode = newCode.replace('%%MINI_LIST_PLACEHOLDER%%', tableCode);

fs.writeFileSync('src/pages/Dashboard.tsx', newCode);
console.log('Swapped!');
