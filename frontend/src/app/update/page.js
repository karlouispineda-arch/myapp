
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import ProtectedRoute from "../components/ProtectedRoute";
import { apiFetch } from "../../lib/api";

export default function UpdatePage() {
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

  // Load the currently logged-in user's information.
  useEffect(() => {
    const storedUser = sessionStorage.getItem("loggedInUser");

    if (!storedUser) {
      router.push("/login");
      return;
    }

    const user = JSON.parse(storedUser);


    setFormData({
      full_name: user.full_name || "",
      nickname: user.nickname || "",
      address: user.address || "",
      birthday: formatBirthday(user.birthday),
      contact_number: user.contact || "",
      username: user.username?.toLowerCase() || "",
      email: user.email?.toLowerCase() || "",
      password: "",
      confirmpass: "",
    });
  }, [router]);

  // Format YYYY-MM-DD into DD/MM/YYYY for display.
  function formatBirthday(value) {
    if (!value) return "";

    const datePart = String(value).slice(0, 10);
    const parts = datePart.split("-");

    if (parts.length !== 3) return datePart;

    const [year, month, day] = parts;

    return `${day}/${month}/${year}`;
  }

  // Format birthday input, just like the signup page.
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

  // Send the updated information to NestJS.
  async function handleSubmit(event) {
    event.preventDefault();

    setMessage("");
    setMessageType("");
    setLoading(true);

    try {
      const response = await apiFetch(
        "/api/update",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${sessionStorage.getItem("accessToken")}`,
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "Update failed."
        );
      }

      // Update the logged-in user's information.
      const updatedUser = {
        ...data.user,
      };

      sessionStorage.setItem(
        "loggedInUser",
        JSON.stringify(updatedUser)
      );

      setMessage(data.message || "Account updated successfully!");
      setMessageType("success");

      // Clear password fields only.
      setFormData((previous) => ({
        ...previous,
        password: "",
        confirmpass: "",
      }));

    } catch (error) {
      setMessage(error.message || "Something went wrong.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-2 block text-sm font-medium text-gray-700";

  return (
    <ProtectedRoute>
      <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-10">
        <section className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-xl">

          {/* Header */}
          <div className="bg-red-800 px-6 py-8 text-center text-white sm:px-10">
            <h1 className="text-3xl font-bold tracking-tight">
              Update Account
            </h1>

            <p className="mt-2 text-sm text-blue-100">
              Modify your personal and account information.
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
                    placeholder="Enter your username"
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
                  <label className={labelClass}>New Password</label>
                  <input
                    className={inputClass}
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Leave blank to keep current password"
                  />
                </div>

                <div>
                  <label className={labelClass}>Confirm New Password</label>
                  <input
                    className={inputClass}
                    type="password"
                    name="confirmpass"
                    value={formData.confirmpass}
                    onChange={handleChange}
                    placeholder="Confirm your new password"
                  />
                </div>

              </div>
            </div>

            {/* Submit */}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-red-800 px-6 py-3 font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Updating..." : "Save Changes"}
              </button>

              <Link
                href="/homepage"
                className="w-full rounded-lg border border-gray-300 px-6 py-3 text-center font-semibold text-gray-700 transition hover:bg-gray-100"
              >
                Cancel
              </Link>

            </div>
          </form>
        </section>
      </main>
    </ProtectedRoute>
  );
}
