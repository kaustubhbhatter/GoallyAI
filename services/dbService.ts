import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import { Goal } from "../types";

export const getUserGoals = async (uid: string): Promise<Goal[] | null> => {
  try {
    const docRef = doc(db, "users", uid);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists() && docSnap.data().goals) {
      return docSnap.data().goals as Goal[];
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching user goals:", error);
    throw error;
  }
};

export const saveUserGoals = async (uid: string, goals: Goal[]): Promise<void> => {
  try {
    const docRef = doc(db, "users", uid);
    // Use merge: true to avoid overwriting other potential user fields in the future
    await setDoc(docRef, { goals }, { merge: true });
  } catch (error) {
    console.error("Error saving user goals:", error);
    throw error;
  }
};
