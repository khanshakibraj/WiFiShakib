const fs = require('fs');

let code = fs.readFileSync('src/pages/PaymentsList.tsx', 'utf8');

code = code.replace(
  "import { Search, Filter, Eye, Edit, Trash2, Plus, FileText } from 'lucide-react';",
  "import { Search, Filter, Eye, Edit, Trash2, Plus, FileText, Download } from 'lucide-react';"
);

fs.writeFileSync('src/pages/PaymentsList.tsx', code);
console.log('Patched PaymentsList.tsx');
