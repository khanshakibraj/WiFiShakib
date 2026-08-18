
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

const firebaseConfig = {
  projectId: "gen-lang-client-0397827901",
  appId: "1:194237551836:web:79e55075e4fa37f1fc5019",
  apiKey: "AIzaSyDlUYiIg54SuXzhYTg1vruftgEowzoYGXM",
  authDomain: "gen-lang-client-0397827901.firebaseapp.com",
  storageBucket: "gen-lang-client-0397827901.firebasestorage.app",
  messagingSenderId: "194237551836",
  measurementId: ""
};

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
