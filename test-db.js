import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, orderBy } from "firebase/firestore";
const firebaseConfig = {
  projectId: "gen-lang-client-0397827901",
  appId: "1:194237551836:web:79e55075e4fa37f1fc5019",
  apiKey: "AIzaSyDlUYiIg54SuXzhYTg1vruftgEowzoYGXM",
  authDomain: "gen-lang-client-0397827901.firebaseapp.com",
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "ai-studio-834ee3b0-b8b1-4164-aec5-e7e787fbfb6a");
async function test() {
  try {
    const snap = await getDocs(query(collection(db, "customers"), orderBy("createdAt", "desc")));
    console.log("Success! size:", snap.size);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}
test();
