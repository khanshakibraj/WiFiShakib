import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
const firebaseConfig = {
  projectId: "gen-lang-client-0397827901",
  appId: "1:194237551836:web:79e55075e4fa37f1fc5019",
  apiKey: "AIzaSyDlUYiIg54SuXzhYTg1vruftgEowzoYGXM",
  authDomain: "gen-lang-client-0397827901.firebaseapp.com",
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
async function test() {
  try {
    const snap = await getDocs(collection(db, "customers"));
    console.log("Success! size:", snap.size);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}
test();
