const fs = require('fs');
let code = fs.readFileSync('src/lib/activityLogger.ts', 'utf8');
code = code.replace("| 'customer_unblocked'", "| 'customer_unblocked'\n  | 'auto_unpaid'");
fs.writeFileSync('src/lib/activityLogger.ts', code);
