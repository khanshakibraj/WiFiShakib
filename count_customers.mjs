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
  const snap = await getDocs(collection(db, 'customers'));
  let todayNew = 0;
  let todayOld = 0;
  let totalToday = 0;
  
  const todayStr = '2026-08-18';
  
  snap.forEach(doc => {
    const data = doc.data();
    let isToday = false;
    
    // Check createdAt timestamp
    if (data.createdAt && typeof data.createdAt.toDate === 'function') {
       const date = data.createdAt.toDate();
       const ds = date.toISOString().split('T')[0];
       if (ds === todayStr) isToday = true;
    } else if (data.createdAt && typeof data.createdAt === 'string') {
       if (data.createdAt.startsWith(todayStr)) isToday = true;
    } else if (data.date === todayStr) {
       isToday = true;
    } else if (data.joinDate === todayStr) {
       isToday = true;
    }

    if (isToday) {
      totalToday++;
      if (data.userType === 'new') todayNew++;
      if (data.userType === 'old') todayOld++;
    }
  });
  
  console.log(`Today Total: ${totalToday}`);
  console.log(`Today New: ${todayNew}`);
  console.log(`Today Old: ${todayOld}`);
}

count().catch(console.error);
