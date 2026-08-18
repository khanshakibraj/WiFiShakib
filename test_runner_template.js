
import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";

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
  const d = await getDoc(doc(db, 'settings', 'whatsapp_templates'));
  if (d.exists()) {
    console.log("Current Templates:", d.data());
  } else {
    console.log("No templates found in DB.");
  }
  process.exit(0);
}
run();
