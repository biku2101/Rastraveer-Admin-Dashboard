"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export interface AdminUserData {
  uid: string;
  email: string | null;
  role: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
}

interface AuthContextType {
  user: FirebaseUser | null;
  adminUser: AdminUserData | null;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  adminUser: null,
  isAdmin: false,
  loading: true,
  login: async () => ({ success: false }),
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUserData | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);
      if (currentUser) {
        try {
          // Verify admin role in Firestore users collection
          const userDocRef = doc(db, "users", currentUser.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const data = userDocSnap.data();
            if (data.role === "admin") {
              setUser(currentUser);
              setAdminUser({
                uid: currentUser.uid,
                email: currentUser.email,
                role: data.role,
                firstName: data.firstName,
                lastName: data.lastName,
                phone: data.phone,
              });
              setIsAdmin(true);
              setLoading(false);
              return;
            }
          }

          // User does not have admin role or document not found
          await signOut(auth);
          setUser(null);
          setAdminUser(null);
          setIsAdmin(false);
        } catch (err) {
          console.error("Error verifying admin role in Firestore:", err);
          await signOut(auth);
          setUser(null);
          setAdminUser(null);
          setIsAdmin(false);
        }
      } else {
        setUser(null);
        setAdminUser(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, pass);
      const loggedUser = userCredential.user;

      // Verify admin role
      const userDocRef = doc(db, "users", loggedUser.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists() || userDocSnap.data()?.role !== "admin") {
        await signOut(auth);
        return {
          success: false,
          error: "Access denied. Your account does not have administrator privileges.",
        };
      }

      const data = userDocSnap.data();
      setUser(loggedUser);
      setAdminUser({
        uid: loggedUser.uid,
        email: loggedUser.email,
        role: data.role,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
      });
      setIsAdmin(true);
      return { success: true };
    } catch (err: unknown) {
      console.error("Login failed:", err);
      let message = "Invalid email or password. Please check your credentials.";
      const errorObj = err as { code?: string; message?: string };
      if (errorObj?.code === "auth/user-not-found" || errorObj?.code === "auth/wrong-password" || errorObj?.code === "auth/invalid-credential") {
        message = "Invalid email or password. Please verify your credentials.";
      } else if (errorObj?.code === "auth/too-many-requests") {
        message = "Too many failed attempts. Please try again later or reset your password.";
      } else if (errorObj?.code === "auth/user-disabled") {
        message = "This admin account has been disabled. Please contact system owner.";
      } else if (errorObj?.code === "auth/network-request-failed") {
        message = "Network error. Please check your internet connection.";
      }
      return { success: false, error: message };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } finally {
      setUser(null);
      setAdminUser(null);
      setIsAdmin(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        adminUser,
        isAdmin,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
