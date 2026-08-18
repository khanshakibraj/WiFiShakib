const fs = require('fs');
let code = fs.readFileSync('src/lib/invoiceGenerator.ts', 'utf8');

code = code.replace("import 'jspdf-autotable';", "import autoTable from 'jspdf-autotable';");
code = code.replace(
  "(doc as any).autoTable({",
  "autoTable(doc, {"
);

fs.writeFileSync('src/lib/invoiceGenerator.ts', code);
console.log('patched invoiceGenerator');
