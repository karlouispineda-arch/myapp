
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import ProtectedRoute from "../components/ProtectedRoute";

export default function Homepage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load logged-in user
  useEffect(() => {
    const storedUser = sessionStorage.getItem("loggedInUser");

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error("Invalid user data:", error);
        sessionStorage.removeItem("loggedInUser");
      }
    }

    setLoading(false);
  }, []);

  // Logout
  function handleLogout() {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("tokenExpiresAt");

    sessionStorage.removeItem("loggedInUser");

    router.replace("/login");
  }

  // Loading screen
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <p className="text-gray-500">Loading homepage...</p>
      </main>
    );
  }

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-slate-100 px-4 py-8">

        {/* Navigation Bar */}
        <nav className="mx-auto flex max-w-6xl items-center justify-between rounded-xl bg-white px-6 py-4 shadow-sm">

          <h1 className="text-xl font-bold text-red-600">
            Avasia - Next.js and Nest.js Application
          </h1>

          <button
            onClick={handleLogout}
            className="rounded-lg bg-red-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-red-600"
          >
            Logout
          </button>

        </nav>

        {/* Main Content */}
        <section className="mx-auto mt-8 max-w-6xl">

          {/* Welcome Section */}
          <div className="rounded-2xl bg-gradient-to-r from-red-800 to-red-800 p-8 text-white shadow-lg">

            <p className="text-sm font-medium text-blue-100">
              Welcome to your dashboard
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              Hello, {user?.username || "Student"}!
            </h2>

            <p className="mt-3 text-blue-100">
              Enjoy your stay! Manage your account using the options below.
            </p>

          </div>

          {/* Account Information */}
          <div className="mt-8">

            <h2 className="mb-4 text-xl font-bold text-slate-800">
              Account Information
            </h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

              {/* Full Name */}
              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="text-sm text-gray-500">Full Name</p>

                <p className="mt-2 font-semibold text-slate-800">
                  {user?.full_name || "Not available"}
                </p>
              </div>

              {/* Username */}
              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="text-sm text-gray-500">Username</p>

                <p className="mt-2 font-semibold text-slate-800">
                  {user?.username || "Not available"}
                </p>
              </div>

              {/* Email */}
              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="text-sm text-gray-500">Email Address</p>

                <p className="mt-2 break-all font-semibold text-slate-800">
                  {user?.email || "Not available"}
                </p>
              </div>

            </div>
          </div>

          {/* Account Management */}
          <div className="mt-8">

            <h2 className="mb-4 text-xl font-bold text-slate-800">
              Account Management
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">

              {/* Update Account */}
              <div className="rounded-xl bg-white p-6 shadow-sm">

                <h3 className="font-bold text-slate-800">
                  Update Account
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  Change your personal information and account details.
                </p>

                <button
                  onClick={() => router.push("/update")}
                  className="mt-5 cursor-pointer rounded-lg bg-slate-970 px-4 py-2 text-sm font-semibold text-slate-500
                  hover:bg-slate-300 hover:text-slate-700 transition
                  "
                >
                  Update Account
                </button>

              </div>

              {/* Delete Account */}
              <div className="rounded-xl bg-white p-6 shadow-sm">

                <h3 className="font-bold text-slate-800">
                  Delete Account
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  Permanently remove your account.
                </p>

                <button
                  onClick={() => router.push("/delete")}
                  className="mt-5 cursor-pointer rounded-lg bg-slate-970 px-4 py-2 text-sm font-semibold text-slate-500
                  hover:bg-slate-300 hover:text-slate-700 transition
                  "
                >
                  Delete Account
                </button>

              </div>

            </div>
          </div>

        </section>

        {/* Footer */}
        <footer className="mx-auto mt-12 max-w-6xl text-center text-sm text-gray-500">
          Made by Karl Louis Pineda - Day 6 Next.js and NestJS Integration Example
        </footer>

      </main>
    </ProtectedRoute>
  );
}
