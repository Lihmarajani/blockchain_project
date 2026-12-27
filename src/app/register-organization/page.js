
"use client";

import { useState } from "react";
import Link from "next/link";

export default function RegisterOrganizationPage() {
  const [formData, setFormData] = useState({
    organizationName: "",
    organizationEmail: "",
    address: "",
    contactNo: "",
    website: "",
    adminFullName: "",
    adminEmail: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/organizations/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          organizationName: formData.organizationName,
          organizationEmail: formData.organizationEmail,
          address: formData.address,
          contactNo: formData.contactNo,
          website: formData.website,
          adminFullName: formData.adminFullName,
          adminEmail: formData.adminEmail,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Registration failed.");
        return;
      }

      setSuccess(
        data.message ||
          "Your organization registration has been submitted."
      );

      setFormData({
        organizationName: "",
        organizationEmail: "",
        address: "",
        contactNo: "",
        website: "",
        adminFullName: "",
        adminEmail: "",
        password: "",
        confirmPassword: "",
      });
    } catch (error) {
      console.error("Registration error:", error);

      setError(
        "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-100";

  const labelClass = "text-sm font-semibold text-slate-700";

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#142d4e] text-xl font-bold text-white">
            DC
          </div>

          <h1 className="mt-5 text-2xl font-bold text-[#142d4e] sm:text-3xl">
            Organization Registration
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Register your organization to participate in the
            Decentralized Digital Certificate Issuance and
            Verification Network.
          </p>
        </div>

        {/* Registration Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          {/* Organization Information */}
          <div>
            <h2 className="text-lg font-bold text-[#142d4e]">
              Organization Information
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Enter your organization's official details.
            </p>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="organizationName" className={labelClass}>
                  Organization Name *
                </label>

                <input
                  id="organizationName"
                  name="organizationName"
                  type="text"
                  required
                  maxLength={191}
                  value={formData.organizationName}
                  onChange={handleChange}
                  placeholder="Enter organization name"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="organizationEmail" className={labelClass}>
                  Organization Email *
                </label>

                <input
                  id="organizationEmail"
                  name="organizationEmail"
                  type="email"
                  required
                  maxLength={191}
                  value={formData.organizationEmail}
                  onChange={handleChange}
                  placeholder="organization@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="contactNo" className={labelClass}>
                  Contact Number
                </label>

                <input
                  id="contactNo"
                  name="contactNo"
                  type="tel"
                  maxLength={50}
                  value={formData.contactNo}
                  onChange={handleChange}
                  placeholder="Enter contact number"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="address" className={labelClass}>
                  Organization Address
                </label>

                <textarea
                  id="address"
                  name="address"
                  rows={3}
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Enter complete organization address"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="website" className={labelClass}>
                  Organization Website
                </label>

                <input
                  id="website"
                  name="website"
                  type="url"
                  value={formData.website}
                  onChange={handleChange}
                  placeholder="https://www.example.com"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="my-8 border-t border-slate-200" />

          {/* Administrator Information */}
          <div>
            <h2 className="text-lg font-bold text-[#142d4e]">
              Organization Administrator
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Create the initial administrator account for your organization.
            </p>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="adminFullName" className={labelClass}>
                  Administrator Full Name *
                </label>

                <input
                  id="adminFullName"
                  name="adminFullName"
                  type="text"
                  required
                  maxLength={191}
                  value={formData.adminFullName}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="adminEmail" className={labelClass}>
                  Administrator Email *
                </label>

                <input
                  id="adminEmail"
                  name="adminEmail"
                  type="email"
                  required
                  maxLength={191}
                  value={formData.adminEmail}
                  onChange={handleChange}
                  placeholder="admin@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="password" className={labelClass}>
                  Password *
                </label>

                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimum 8 characters"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="confirmPassword" className={labelClass}>
                  Confirm Password *
                </label>

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div
              role="alert"
              className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div
              role="status"
              className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
            >
              {success}

              <p className="mt-2 font-medium">
                You may log in after the Platform Administrator approves
                your organization.
              </p>
            </div>
          )}

          {/* Submit */}
          <div className="mt-8">
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-teal-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Submitting Registration..."
                : "Submit Organization Registration"}
            </button>
          </div>

          <p className="mt-5 text-center text-sm text-slate-500">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-semibold text-teal-700 hover:text-teal-800"
            >
              Sign in
            </Link>
          </p>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Decentralized Digital Certificate Issuance and Verification
          Network
        </p>
      </div>
    </main>
  );
}
