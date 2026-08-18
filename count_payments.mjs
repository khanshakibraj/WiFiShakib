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

async function count() {
  const snap = await getDocs(collection(db, 'payments'));
  let todayPaymentsCount = 0;
  
  const todayStr = '2026-08-18';
  
  snap.forEach(doc => {
    const data = doc.data();
    let isToday = false;
    
    if (data.date === todayStr) {
       isToday = true;
    } else if (data.createdAt && typeof data.createdAt.toDate === 'function') {
       const date = data.createdAt.toDate();
       const ds = date.toISOString().split('T')[0];
       if (ds === todayStr) isToday = true;
    } else if (data.createdAt && typeof data.createdAt === 'string' && data.createdAt.startsWith(todayStr)) {
       isToday = true;
    }

    if (isToday) {
      todayPaymentsCount++;
      console.log(`Payment: ${data.customerName}, Status: ${data.status}, Amount: ${data.amount}`);
    }
  });
  
  console.log(`Total Payments Today: ${todayPaymentsCount}`);
}

count().catch(console.error);
