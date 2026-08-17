"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function HomePage() {
  const router = useRouter();
  const { user, isAdmin, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (user && isAdmin) {
        router.replace("/dashboard");
      } else {
        router.replace("/login");
      }
    }
  }, [user, isAdmin, loading, router]);

  return null;
}

