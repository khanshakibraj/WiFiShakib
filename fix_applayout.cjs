const fs = require('fs');
let code = fs.readFileSync('src/layouts/AppLayout.tsx', 'utf8');

if (code.indexOf('Receipt') === -1) {
    code = code.replace("Settings2 } from 'lucide-react'", "Settings2, Receipt } from 'lucide-react'");
    fs.writeFileSync('src/layouts/AppLayout.tsx', code);
    console.log('Fixed AppLayout');
}
