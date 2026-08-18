import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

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
export const auth = getAuth(app);

// Use the dynamically provisioned database id
export const db = getFirestore(app, "ai-studio-834ee3b0-b8b1-4164-aec5-e7e787fbfb6a");
