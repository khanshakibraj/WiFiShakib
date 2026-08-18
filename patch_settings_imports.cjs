const fs = require('fs');
let code = fs.readFileSync('src/pages/Settings.tsx', 'utf8');

code = code.replace("import { doc, getDoc, setDoc } from 'firebase/firestore';", "import { doc, getDoc, setDoc, writeBatch, collection, getDocs } from 'firebase/firestore';");

fs.writeFileSync('src/pages/Settings.tsx', code);
console.log('Fixed imports');
