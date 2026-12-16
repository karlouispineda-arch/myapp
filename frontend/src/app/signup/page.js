
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import GuestRoute from "../components/GuestRoute";
import { apiFetch } from "../../lib/api";

export default function SignupPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    full_name: "",
    nickname: "",
    address: "",
    birthday: "",
    contact_number: "",
    username: "",
    email: "",
    password: "",
    confirmpass: "",
  });

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);

  // Handles input changes.
  // Birthday formatting is only for display; validation stays in NestJS.
  function handleChange(event) {
    const { name, value } = event.target;

    let updatedValue = value;

    if (name === "birthday") {
      const digits = value.replace(/\D/g, "").slice(0, 8);

      if (digits.length > 4) {
        updatedValue =
          digits.slice(0, 2) +
          "/" +
          digits.slice(2, 4) +
          "/" +
          digits.slice(4);
      } else if (digits.length > 2) {
        updatedValue =
          digits.slice(0, 2) + "/" + digits.slice(2);
      } else {
        updatedValue = digits;
      }
    } else if (name === "username" || name === "email") {
      updatedValue = value.toLowerCase();
    }

    setFormData((previous) => ({
      ...previous,
      [name]: updatedValue,
    }));
  }

  // Sends the signup data to NestJS.
  
async function handleSubmit(event) {
  event.preventDefault();

  setMessage("");
  setMessageType("");
  setLoading(true);

  try {
    const response = await apiFetch(
      "/api/signup",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Registration failed."
      );
    }

    // Get the existing registered users from localStorage.
    // const existingUsers = JSON.parse(
    //   localStorage.getItem("users") || "[]"
    // );

    // // Add the newly registered user.
    // existingUsers.push(data.user);

    // // Save the updated users array.
    // localStorage.setItem("users", JSON.stringify(existingUsers));

    setMessage(data.message || "Registration successful!");
    setMessageType("success");
    router.replace("/login");

    // Clear the form.
    setFormData({
      full_name: "",
      nickname: "",
      address: "",
      birthday: "",
      contact_number: "",
      username: "",
      email: "",
      password: "",
      confirmpass: "",
    });

    // console.log("Registered users:", existingUsers);

    

  } catch (error) {
    setMessage(error.message || "Something went wrong.");
    setMessageType("error");
  } finally {
    setLoading(false);
  }
}


  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-red-800 focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-2 block text-sm font-medium text-gray-700";

  return (
    <GuestRoute>
      <main className="flex min-h-screen items-center justify-center bg-slate-500 px-4 py-10">
        <section className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-xl">
          {/* Header */}
          <div className="bg-red-700 px-6 py-8 text-center text-white sm:px-10">
            <h1 className="text-3xl font-bold tracking-tight">
              Create an Account
            </h1>
            <p className="mt-2 text-sm text-red-100">
              Fill in your information to register.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-10">
            {/* Backend response message */}
            {message && (
              <div
                className={`rounded-lg border px-4 py-3 text-sm ${
                  messageType === "success"
                    ? "border-green-200 bg-green-50 text-green-700"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {message}
              </div>
            )}

            {/* Personal Information */}
            <div>
              <h2 className="mb-4 border-b border-gray-200 pb-2 text-lg font-semibold text-gray-800">
                Personal Information
              </h2>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Full Name</label>
                  <input
                    className={inputClass}
                    type="text"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                  />
                </div>

                <div>
                  <label className={labelClass}>Nickname</label>
                  <input
                    className={inputClass}
                    type="text"
                    name="nickname"
                    value={formData.nickname}
                    onChange={handleChange}
                    placeholder="Enter your nickname"
                  />
                </div>

                <div>
                  <label className={labelClass}>Address</label>
                  <input
                    className={inputClass}
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Enter your address"
                  />
                </div>

                <div>
                  <label className={labelClass}>Birthday</label>
                  <input
                    className={inputClass}
                    type="text"
                    name="birthday"
                    value={formData.birthday}
                    onChange={handleChange}
                    placeholder="DD/MM/YYYY"
                    maxLength={10}
                  />
                </div>

                <div>
                  <label className={labelClass}>Contact Number</label>
                  <input
                    className={inputClass}
                    type="text"
                    name="contact_number"
                    value={formData.contact_number}
                    onChange={handleChange}
                    placeholder="Enter your contact number"
                  />
                </div>
              </div>
            </div>

            {/* Account Information */}
            <div>
              <h2 className="mb-4 border-b border-gray-200 pb-2 text-lg font-semibold text-gray-800">
                Account Information
              </h2>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Username</label>
                  <input
                    className={inputClass}
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Choose a username"
                  />
                </div>

                <div>
                  <label className={labelClass}>Email Address</label>
                  <input
                    className={inputClass}
                    type="text"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                  />
                </div>

                <div>
                  <label className={labelClass}>Password</label>
                  <input
                    className={inputClass}
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Create a password"
                  />
                </div>

                <div>
                  <label className={labelClass}>Confirm Password</label>
                  <input
                    className={inputClass}
                    type="password"
                    name="confirmpass"
                    value={formData.confirmpass}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                  />
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-red-800 px-6 py-3 font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Registering..." : "Create Account"}
              </button>

              <p className="mt-5 text-center text-sm text-gray-600">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-red-700 hover:text-red-900 hover:underline"
                >
                  Login here
                </Link>
              </p>
            </div>
          </form>
        </section>
      </main>
    </GuestRoute>
  );
}
