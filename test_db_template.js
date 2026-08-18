import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore";
import fs from 'fs';

const firebaseFile = fs.readFileSync('src/lib/firebase.ts', 'utf-8');
const configMatch = firebaseFile.match(/const firebaseConfig = ({[\s\S]*?});/);

if (!configMatch) {
    console.error("Could not find firebase config");
    process.exit(1);
}

const configStr = configMatch[1].replace(/import\.meta\.env\.VITE_[A-Z_]+/g, (match) => {
    return `"${process.env[match.replace('import.meta.env.', '')] || ''}"`;
});

const code = `
import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";

const firebaseConfig = ${configStr};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function run() {
  const d = await getDoc(doc(db, 'settings', 'whatsapp_templates'));
  if (d.exists()) {
    console.log("Current Templates:", d.data());
  } else {
    console.log("No templates found in DB.");
  }
  process.exit(0);
}
run();
`;

fs.writeFileSync('test_runner_template.js', code);
