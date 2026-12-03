import { auth, db } from "./firebase";
import {
  signInWithEmailAndPassword,
  signOut,
  User as FirebaseUser,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

export async function loginAdmin(email: string, pass: string): Promise<{ success: boolean; error?: string; user?: FirebaseUser }> {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, pass);
    const user = userCredential.user;

    // Check admin role in Firestore
    const userDocRef = doc(db, "users", user.uid);
    const userDocSnap = await getDoc(userDocRef);

    if (!userDocSnap.exists() || userDocSnap.data()?.role !== "admin") {
      await signOut(auth);
      return {
        success: false,
        error: "Access denied. Your account does not have administrator privileges.",
      };
    }

    return { success: true, user };
  } catch (err: unknown) {
    console.error("Firebase login error:", err);
    let message = "Invalid email or password. Please verify your credentials.";
    const errorObj = err as { code?: string; message?: string };
    if (errorObj?.code === "auth/user-not-found" || errorObj?.code === "auth/wrong-password" || errorObj?.code === "auth/invalid-credential") {
      message = "Invalid email or password. Please verify your credentials.";
    } else if (errorObj?.code === "auth/too-many-requests") {
      message = "Too many failed attempts. Please try again later.";
    } else if (errorObj?.code === "auth/user-disabled") {
      message = "This account has been disabled.";
    } else if (errorObj?.code === "auth/network-request-failed") {
      message = "Network error. Please check your internet connection.";
    }
    return { success: false, error: message };
  }
}

export async function logoutAdmin(): Promise<void> {
  await signOut(auth);
}

