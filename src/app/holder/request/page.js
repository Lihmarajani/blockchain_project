
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function GoodMoralRequestPage() {
  const router = useRouter();

  const [organizations, setOrganizations] = useState([]);
  const [organizationId, setOrganizationId] = useState("");
  const [purpose, setPurpose] = useState("");

  const [loadingOrganizations, setLoadingOrganizations] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadOrganizations() {
      try {
        const response = await fetch("/api/organizations/approved", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load approved organizations."
          );
        }

        setOrganizations(data.organizations || []);
      } catch (err) {
        setError(err.message || "Unable to load organizations.");
      } finally {
        setLoadingOrganizations(false);
      }
    }

    loadOrganizations();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!organizationId) {
      setError("Please select an organization.");
      return;
    }

    if (purpose.trim().length < 10) {
      setError("Please provide a purpose with at least 10 characters.");
      return;
    }

    if (purpose.trim().length > 1000) {
      setError("Purpose cannot exceed 1,000 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/requests/good-moral", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          organizationId,
          purpose: purpose.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to submit your request."
        );
      }

      setSuccess(
        `Your request was submitted successfully. Request Number: ${data.requestNumber}`
      );

      setPurpose("");
      setOrganizationId("");

      router.refresh();
    } catch (err) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-xl font-bold tracking-wide text-[#142d4e]">
              CERTCHAIN
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Certificate Holder Portal
            </p>
          </div>

          <Link
            href="/holder"
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">
            Certificate Services
          </p>

          <h2 className="mt-2 text-3xl font-bold text-[#142d4e]">
            Good Moral Certificate Request
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Complete the form below to request a Good Moral Certificate
            from an approved organization.
          </p>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label
                htmlFor="organization"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Issuing Organization
                <span className="text-red-500"> *</span>
              </label>

              <select
                id="organization"
                value={organizationId}
                onChange={(event) => setOrganizationId(event.target.value)}
                disabled={loadingOrganizations || submitting}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
              >
                <option value="">
                  {loadingOrganizations
                    ? "Loading organizations..."
                    : "Select an organization"}
                </option>

                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                    {organization.address
                      ? ` — ${organization.address}`
                      : ""}
                  </option>
                ))}
              </select>

              {!loadingOrganizations && organizations.length === 0 && (
                <p className="mt-2 text-sm text-amber-600">
                  No approved organizations are currently available.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="purpose"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Purpose of Request
                <span className="text-red-500"> *</span>
              </label>

              <textarea
                id="purpose"
                value={purpose}
                onChange={(event) => setPurpose(event.target.value)}
                disabled={submitting}
                required
                minLength={10}
                maxLength={1000}
                rows={5}
                placeholder="Explain why you need the Good Moral Certificate. For example: employment, scholarship application, school requirement, or other official purposes."
                className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
              />

              <p className="mt-2 text-right text-xs text-slate-400">
                {purpose.length}/1000 characters
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
              >
                {success}
                <p className="mt-2">
                  You can monitor your request from your dashboard.
                </p>
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
              <Link
                href="/holder"
                className="inline-flex justify-center rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={
                  submitting ||
                  loadingOrganizations ||
                  organizations.length === 0
                }
                className="rounded-lg bg-[#142d4e] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1d426e] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Request"}
              </button>
            </div>
          </form>
        </section>

        <div className="mt-6 rounded-lg border border-blue-100 bg-blue-50 p-4">
          <p className="text-sm font-semibold text-[#142d4e]">
            Important Information
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            After submission, your request will be marked as Pending.
            The selected organization must review it before it can be
            approved or rejected.
          </p>
        </div>

        <footer className="mt-10 border-t border-slate-200 pt-6 text-center text-xs text-slate-400">
          Decentralized Digital Certificate Issuance and Verification Network
        </footer>
      </main>
    </div>
  );
}
