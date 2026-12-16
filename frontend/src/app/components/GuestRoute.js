
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function GuestRoute({ children }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    const expiration = Number(sessionStorage.getItem("tokenExpiresAt"));

    if (token && expiration && Date.now() < expiration) {
      router.replace("/homepage");
      return;
    }

    // Clear expired or incomplete sessions
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("tokenExpiresAt");
    sessionStorage.removeItem("loggedInUser");

    setAuthorized(true);
  }, [router]);

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500 text-lg">
          Checking authentication...
        </p>
      </div>
    );
  }

  return children;
}
