const fs = require('fs');
let code = fs.readFileSync('src/lib/autoUnpaid.ts', 'utf8');

// I will remove the "once per day" check for now so the user can see it trigger immediately upon page reload.
code = code.replace("if (lastRun === today) return;", "// if (lastRun === today) return; // Temporarily disabled for testing");

fs.writeFileSync('src/lib/autoUnpaid.ts', code);
console.log('patched auto unpaid check to run every time');
