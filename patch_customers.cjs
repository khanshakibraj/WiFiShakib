const fs = require('fs');

let code = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

code = code.replace(
  "Copy, Users, UserCheck, UserX, Phone, Home, Filter, UserPlus, History, AlertCircle } from 'lucide-react';",
  "Copy, Users, UserCheck, UserX, Phone, Home, Filter, UserPlus, History, AlertCircle, Download } from 'lucide-react';"
);

fs.writeFileSync('src/pages/Customers.tsx', code);
console.log('Patched Customers.tsx');
