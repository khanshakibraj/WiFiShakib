import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, where } from "firebase/firestore";
import fs from 'fs';

const firebaseFile = fs.readFileSync('src/lib/firebase.ts', 'utf-8');
const configMatch = firebaseFile.match(/const firebaseConfig = ({[\s\S]*?});/);

if (!configMatch) {
    console.error("Could not find firebase config");
    process.exit(1);
}

console.log("Checking customer unpaid status...");
