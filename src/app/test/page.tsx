"use client";
import { useEffect, useState } from "react";
import { collection, getDocs, limit, query } from "firebase/firestore";
import { db } from "@/lib/firebase"; // Adjust this path to wherever your firebase.ts is

export default function SmokeTestPage() {
    const [status, setStatus] = useState("Testing connection...");

    useEffect(() => {
        const testConnection = async () => {
            try {
                // Just testing if we can reach Firestore at all
                const q = query(collection(db, "users"), limit(1));
                const snapshot = await getDocs(q);

                console.log("🔥 Firebase connected! Doc count:", snapshot.size);
                if (!snapshot.empty) {
                    console.log("Sample Data:", snapshot.docs[0].data());
                }
                setStatus("✅ Connection successful! Check browser console for details.");
            } catch (error) {
                console.error("Firebase connection failed:", error);
                setStatus("❌ Connection failed. Check browser console.");
            }
        };

        testConnection();
    }, []);

    return (
        <div className="p-10 font-sans">
            <h1 className="text-2xl font-bold mb-4">Firebase Smoke Test</h1>
            <p>{status}</p>
        </div>
    );
}