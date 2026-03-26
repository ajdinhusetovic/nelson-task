import { getApp, getApps, initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.API_KEY,
  authDomain: "nelson-task.firebaseapp.com",
  projectId: "nelson-task",
  storageBucket: "nelson-task.firebasestorage.app",
  messagingSenderId: "919949343383",
  appId: "1:919949343383:web:d84f873a5ebf08623a47d2",
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);
