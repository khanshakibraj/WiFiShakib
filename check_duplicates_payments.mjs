import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "gen-lang-client-0397827901",
  appId: "1:194237551836:web:79e55075e4fa37f1fc5019",
  apiKey: "AIzaSyDlUYiIg54SuXzhYTg1vruftgEowzoYGXM",
  authDomain: "gen-lang-client-0397827901.firebaseapp.com"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "ai-studio-834ee3b0-b8b1-4164-aec5-e7e787fbfb6a");

async function check() {
  const snap = await getDocs(collection(db, 'payments'));
  const phoneMap = {};
  const duplicates = [];

  snap.forEach(doc => {
    const data = doc.data();
    let phone = data.phoneNumber || data.phone;
    if (phone && phone !== '-') {
        // Strip non-numeric characters for comparison, in case there are spaces or + signs
        const normalizedPhone = phone.replace(/[^0-9+]/g, '');
        if (!normalizedPhone) return;
        
        if (phoneMap[normalizedPhone]) {
            if (!phoneMap[normalizedPhone].includes(data.customerName)) {
                 phoneMap[normalizedPhone].push(data.customerName);
            }
        } else {
            phoneMap[normalizedPhone] = [data.customerName];
        }
    }
  });

  for (const [phone, names] of Object.entries(phoneMap)) {
    if (names.length > 1) {
        duplicates.push({ phone, names });
    }
  }

  if (duplicates.length > 0) {
      console.log("Found duplicates in Payments:");
      duplicates.forEach(d => {
          console.log(`Phone: ${d.phone} => Names: ${d.names.join(', ')}`);
      });
  } else {
      console.log("No duplicate phone numbers found in Payments.");
  }
}

check().catch(console.error);
