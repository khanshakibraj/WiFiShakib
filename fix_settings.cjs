const fs = require('fs');
let code = fs.readFileSync('src/pages/Settings.tsx', 'utf8');
code = code.replace("import { Switch } from '../components/ui/switch';", "");
fs.writeFileSync('src/pages/Settings.tsx', code);
