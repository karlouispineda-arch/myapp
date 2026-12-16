"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import ProtectedRoute from "../components/ProtectedRoute";
import { apiFetch } from "../../lib/api";

export default function DeletePage() {
    const router = useRouter();

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);
    const [message, setMessage] = useState("");
    const [deleted, setDeleted] = useState(false);

    // Load logged-in user
    useEffect(() => {
      const storedUser = localStorage.getItem("loggedInUser");

      if (storedUser) {
          try {
              setUser(JSON.parse(storedUser));
          } catch (error) {
              console.error("Invalid user data:", error);
              localStorage.removeItem("loggedInUser");
          }
      }
      setLoading(false);
    }, []);

    // Handle account deletion
    const handleDelete = async (e) => {
        e.preventDefault();
        if (!user) return;

        setDeleting(true);
        setMessage("");

        try {
            const response = await apiFetch("/api/delete", {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${sessionStorage.getItem("accessToken")}`,
                },
            });

           if (response.ok) {
              sessionStorage.removeItem("accessToken");
              sessionStorage.removeItem("tokenExpiresAt");

              localStorage.removeItem("loggedInUser");

              setDeleted(true);
              setMessage("Your account has been deactivated.");
            } else {
                const errorData = await response.json();
                setMessage(errorData.message || "Failed to delete account.");
            }
        } catch (error) {
            console.error("Error deleting account:", error);
            setMessage("An error occurred while deleting the account.");
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return <div>Loading...</div>;
    }

return (
    <ProtectedRoute>
      <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-10">
        <section className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl sm:p-10">

          {!deleted ? (
            <>
              {/* Header */}
              <div className="mb-6">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <span className="text-2xl">!</span>
                </div>

                <h1 className="text-3xl font-bold text-gray-900">
                  Delete Account
                </h1>

                <p className="mt-3 text-sm leading-6 text-gray-600">
                  Are you sure you want to deactivate your account?
                  You will no longer be able to log in using this account.
                </p>
              </div>

              {/* Account Information */}
              {user && (
                <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <p className="text-sm text-gray-500">
                    Account to be deactivated
                  </p>

                  <p className="mt-1 font-semibold text-gray-900">
                    {user.full_name}
                  </p>

                  <p className="text-sm text-gray-600">
                    @{user.username}
                  </p>

                  <p className="text-sm text-gray-600">
                    {user.email}
                  </p>
                </div>
              )}

              {/* Backend response */}
              {message && (
                <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {message}
                </div>
              )}

              {/* Delete Form */}
              <form onSubmit={handleDelete} className="space-y-3">
                <button
                  type="submit"
                  disabled={deleting || !user}
                  className="w-full rounded-lg bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deleting ? "Deactivating..." : "Delete Account"}
                </button>

                <Link
                  href="/homepage"
                  className="block w-full rounded-lg border border-gray-300 px-6 py-3 text-center font-semibold text-gray-700 transition hover:bg-gray-100"
                >
                  Cancel
                </Link>
              </form>
            </>
          ) : (
            <div className="py-6 text-center">
              <div className="mb-4 text-5xl text-green-600">
                ✓
              </div>

              <h1 className="text-2xl font-bold text-gray-900">
                Account Deactivated
              </h1>

              <p className="mt-3 text-sm text-gray-600">
                {message}
              </p>

              <Link
                href="/login"
                className="mt-6 inline-block rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white transition hover:bg-blue-800"
              >
                Back to Login
              </Link>
            </div>
          )}

        </section>
      </main>
    </ProtectedRoute>
  );
}