
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function HolderCertificatesPage() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCertificates() {
      try {
        const response = await fetch("/api/certificates", {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to load certificates."
          );
        }

        setCertificates(result.certificates || []);
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    }

    loadCertificates();
  }, []);

  function formatDate(date) {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  function formatEventDate(startsAt, endsAt) {
    if (!startsAt) return "Not available";

    const start = new Date(startsAt);
    const end = endsAt ? new Date(endsAt) : null;

    if (!end) return formatDate(startsAt);

    const sameDay =
      start.getFullYear() === end.getFullYear() &&
      start.getMonth() === end.getMonth() &&
      start.getDate() === end.getDate();

    if (sameDay) return formatDate(startsAt);

    return `${formatDate(startsAt)} – ${formatDate(endsAt)}`;
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <Link
            href="/holder"
            className="text-sm font-medium text-slate-500 hover:text-teal-700"
          >
            ← Back to Dashboard
          </Link>

          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            My Certificates
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            View and download your issued digital certificates.
          </p>
        </div>

        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm text-slate-500">
              Loading your certificates...
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && certificates.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
            <h2 className="text-lg font-semibold text-slate-800">
              No Certificates Yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Your issued certificates will appear here once an organization
              approves your request and issues your certificate.
            </p>

            <Link
              href="/holder/request"
              className="mt-6 inline-flex rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Request Good Moral Certificate
            </Link>
          </div>
        )}

        {!loading && !error && certificates.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="font-semibold text-slate-800">
                Issued Certificates ({certificates.length})
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Certificate Number</th>
                    <th className="px-6 py-4">Type</th>
                    <th className="px-6 py-4">Certificate Details</th>
                    <th className="px-6 py-4">Organization</th>
                    <th className="px-6 py-4">Date Issued</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {certificates.map((certificate) => {
                    const event = certificate.attendance?.event;

                    return (
                      <tr key={certificate.id}>
                        <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                          {certificate.certificateNumber}
                        </td>

                        <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                          {certificate.type === "GOOD_MORAL"
                            ? "Good Moral Certificate"
                            : certificate.type === "EVENT_PARTICIPATION"
                              ? "Event Participation Certificate"
                              : certificate.type}
                        </td>

                        <td className="min-w-56 px-6 py-4 text-slate-600">
                          {certificate.type === "EVENT_PARTICIPATION" ? (
                            event ? (
                              <div className="space-y-1">
                                <p className="font-semibold text-slate-800">
                                  {event.title}
                                </p>
                                <p className="text-xs">
                                  Venue: {event.venue || "Not available"}
                                </p>
                                <p className="text-xs">
                                  Date:{" "}
                                  {formatEventDate(
                                    event.startsAt,
                                    event.endsAt
                                  )}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">
                                Event information unavailable
                              </span>
                            )
                          ) : (
                            <span className="text-slate-500">
                              Good Moral
                            </span>
                          )}
                        </td>

                        <td className="min-w-48 px-6 py-4 text-slate-600">
                          <p>{certificate.organization.name}</p>
                          {certificate.organization.address && (
                            <p className="mt-1 text-xs text-slate-400">
                              {certificate.organization.address}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                          {formatDate(certificate.issuedAt)}
                        </td>

                        <td className="whitespace-nowrap px-6 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              certificate.status === "ACTIVE"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {certificate.status}
                          </span>

                          {certificate.status === "REVOKED" &&
                            certificate.revokedReason && (
                              <p className="mt-2 max-w-xs text-xs text-red-600">
                                {certificate.revokedReason}
                              </p>
                            )}
                        </td>

                        <td className="whitespace-nowrap px-6 py-4">
                          <a
                            href={`/api/certificates/${encodeURIComponent(
                              certificate.id
                            )}/pdf`}
                            className="font-semibold text-teal-700 hover:text-teal-900"
                          >
                            Download PDF
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
