const fs = require('fs');
let code = fs.readFileSync('src/lib/autoUnpaid.ts', 'utf8');
code = code.replace("source: 'System',", "source: 'system',");
fs.writeFileSync('src/lib/autoUnpaid.ts', code);
