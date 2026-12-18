"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Swal from "sweetalert2";

import GuestRoute from "../components/GuestRoute";
import { apiFetch } from "../../lib/api";

export default function LoginPage() {
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();

    setError("");

    // Frontend validation
    if (!identifier.trim() || !password) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      setLoading(true);

      const response = await apiFetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password: password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(result.message)
            ? result.message.join(", ")
            : result.message || "Login failed."
        );
      }

      if (!result.accessToken) {
        throw new Error("Authentication token was not received.");
      }

      sessionStorage.setItem("accessToken", result.accessToken);

      sessionStorage.setItem(
        "loggedInUser",
        JSON.stringify(result.user)
      );

      sessionStorage.setItem(
        "tokenExpiresAt",
        String(Date.now() + result.expiresIn * 1000)
      );

      await Swal.fire({
        icon: "success",
        title: result.message || "Login successful!",
      });

      setIdentifier("");
      setPassword("");

      router.push("/homepage");

    } catch (err) {
      console.error("Login error:", err);
      setError(err.message || "Unable to login. Please try again.");

    } finally {
      setLoading(false);
    }
  }

  return (
    <GuestRoute>
      <main className="flex min-h-screen items-center justify-center bg-slate-500 px-4 py-8">

        <div className="w-full max-w-lg rounded-2xl border border-blue-200 bg-white p-8 shadow-lg">

          {/* Header */}
          <div className="mb-6 text-center">

            <h1 className="text-3xl font-bold text-red-800">
              Login
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Please enter your username or email and password to login.
            </p>

          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-5">

            {/* Username or Email */}
            <div>

              <label
                htmlFor="identifier"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Username or Email:
              </label>

              <input
                type="text"
                id="identifier"
                name="identifier"
                placeholder="Enter your username or email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value.toLowerCase())}
                autoComplete="username"
                className="w-full rounded-lg border border-blue-200 px-4 py-3 text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

            </div>

            {/* Password */}
            <div>

              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Password:
              </label>

              <input
                type="password"
                id="password"
                name="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full rounded-lg border border-blue-200 px-4 py-3 text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

            </div>

            {/* Error Message */}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-2">

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-red-800 px-5 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Logging in..." : "Login"}
              </button>

            </div>

          </form>

          {/* Signup Link */}
          <div className="mt-6 text-center text-sm text-gray-600">

            Don't have an account?{" "}

            <Link
              href="/signup"
              className="font-semibold text-red-600 hover:text-red-800 hover:underline"
            >
              Sign up here.
            </Link>

          </div>

        </div>

      </main>
    </GuestRoute>
  );
}
