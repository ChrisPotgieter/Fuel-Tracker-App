/**
 * Firebase app used by every service.
 * Exports the shared Auth and Firestore instances. Do not call
 * initializeApp again elsewhere.
 */

import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBKWTFc8A1pYuyM9PNvJrzrYQ7Y3esDo0Q",
  authDomain: "ftsm-web-platform.firebaseapp.com",
  projectId: "ftsm-web-platform",
  storageBucket: "ftsm-web-platform.firebasestorage.app",
  messagingSenderId: "864589195467",
  appId: "1:864589195467:web:39dbe419610b181010134e",
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
