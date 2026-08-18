const fs = require('fs');
let code = fs.readFileSync('src/pages/PaymentDetails.tsx', 'utf8');
code = code.replace("import { Payment } from '../hooks/useData';", "import { Payment } from '../hooks/useData';\nimport { useSettings } from '../hooks/useSettings';");
fs.writeFileSync('src/pages/PaymentDetails.tsx', code);
