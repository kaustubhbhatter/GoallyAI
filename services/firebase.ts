import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAYTTANU8bM8FZAiDoZEdyYKHT7Cj43L-Y",
  authDomain: "goally-dda53.firebaseapp.com",
  projectId: "goally-dda53",
  storageBucket: "goally-dda53.firebasestorage.app",
  messagingSenderId: "230771902995",
  appId: "1:230771902995:web:72b1513208c0c960600de6",
  measurementId: "G-0XJZ5VNGE3"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

export { auth, googleProvider, db };
