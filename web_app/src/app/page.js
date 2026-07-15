"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Auth from "../components/Auth";

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      router.push("/dashboard");
    } else {
      setLoading(false);
    }
  }, [router]);

  if (loading) return null; // Or a nice spinner

  return <Auth onLogin={() => router.push("/dashboard")} />;
}
