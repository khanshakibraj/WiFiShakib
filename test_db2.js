import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, where } from "firebase/firestore";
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

// Write a small vite script to run
const code = `
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

const firebaseConfig = ${configStr};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function run() {
  const snap = await getDocs(collection(db, 'customers'));
  console.log("Total Customers:", snap.size);
  let unpaidCount = 0;
  let paidCount = 0;
  
  snap.forEach(d => {
    const c = d.data();
    if (c.status === 'active') {
       if (c.paymentStatus === 'unpaid' || (c.totalUnpaid && c.totalUnpaid > 0)) {
          unpaidCount++;
       } else {
          paidCount++;
       }
    }
  });
  
  console.log("Active Paid:", paidCount);
  console.log("Active Unpaid:", unpaidCount);
  process.exit(0);
}
run();
`;

fs.writeFileSync('test_runner.js', code);
