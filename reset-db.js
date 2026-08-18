import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, deleteDoc, doc } from "firebase/firestore";

const firebaseConfig = {
  projectId: "gen-lang-client-0397827901",
  appId: "1:194237551836:web:79e55075e4fa37f1fc5019",
  apiKey: "AIzaSyDlUYiIg54SuXzhYTg1vruftgEowzoYGXM",
  authDomain: "gen-lang-client-0397827901.firebaseapp.com",
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "ai-studio-834ee3b0-b8b1-4164-aec5-e7e787fbfb6a");

async function clearDB() {
  const cSnap = await getDocs(collection(db, 'customers'));
  for (const d of cSnap.docs) {
    await deleteDoc(doc(db, 'customers', d.id));
  }
  
  const pSnap = await getDocs(collection(db, 'payments'));
  for (const d of pSnap.docs) {
    await deleteDoc(doc(db, 'payments', d.id));
  }
  console.log("All data cleared.");
  process.exit(0);
}
clearDB();
