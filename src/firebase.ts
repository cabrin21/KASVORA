// src/firebase.ts
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyAJJhlRssl780KMtPwv5-DfOjVy0FSh11U",
  authDomain: "kasvora-271e1.firebaseapp.com",
  projectId: "kasvora-271e1",
  storageBucket: "kasvora-271e1.firebasestorage.app",
  messagingSenderId: "750569928417",
  appId: "1:750569928417:web:c9e3f39b13157c608de9a0"
};


const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
const analytics = getAnalytics(app);

export { auth, provider, analytics };
