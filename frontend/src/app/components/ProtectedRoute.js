"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function ProtectedRoute({ children }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    const expiration = Number(
        sessionStorage.getItem("tokenExpiresAt")
    );

    if (!token || !expiration || Date.now() > expiration) {
        sessionStorage.removeItem("accessToken");
        sessionStorage.removeItem("tokenExpiresAt");
        sessionStorage.removeItem("loggedInUser");

        router.replace("/login");
        return;
    }
    setAuthorized(true);
  }, [router]);

  if (!authorized) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <p className="text-gray-500 text-lg">Checking authentication...</p>
        </div>
    );
  }
  return children;
}