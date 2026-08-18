const fs = require('fs');

let code = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

code = code.replace(
  "AlertCircle } from 'lucide-react';",
  "AlertCircle, Download } from 'lucide-react';"
);

fs.writeFileSync('src/pages/Customers.tsx', code);
console.log('Patched Customers.tsx again');
