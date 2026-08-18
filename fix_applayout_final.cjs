const fs = require('fs');
let code = fs.readFileSync('src/layouts/AppLayout.tsx', 'utf8');

code = code.replace("MessageCircle\\n} from 'lucide-react';", "MessageCircle,\\n  Receipt\\n} from 'lucide-react';");
// just in case
code = code.replace("MessageCircle} from 'lucide-react';", "MessageCircle, Receipt} from 'lucide-react';");
code = code.replace(/MessageCircle(\\r?\\n)?} from 'lucide-react';/, "MessageCircle, Receipt$1} from 'lucide-react';");

fs.writeFileSync('src/layouts/AppLayout.tsx', code);
console.log('Fixed AppLayout for real');
