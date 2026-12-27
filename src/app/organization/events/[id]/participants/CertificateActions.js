
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CertificateActions({
  eventId,
  attendanceId,
  attendanceStatus,
  eventStatus,
  certificate,
}) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const eligible =
    attendanceStatus === "PRESENT" &&
    eventStatus === "COMPLETED";

  async function issueCertificate() {
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `/api/events/${eventId}/participants/${attendanceId}/certificate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to issue certificate."
        );
      }

      setMessage("Certificate issued successfully.");
      router.refresh();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  if (certificate) {
    return (
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-emerald-700">
          Certificate Issued
        </span>

        <a
          href={`/api/certificates/${certificate.id}/pdf`}
          className="inline-flex justify-center rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
        >
          Download PDF
        </a>
      </div>
    );
  }

  if (!eligible) {
    return (
      <span className="text-xs text-slate-400">
        {attendanceStatus !== "PRESENT"
          ? "Not eligible"
          : "Awaiting event completion"}
      </span>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={issueCertificate}
        disabled={loading}
        className="rounded-lg bg-[#142d4e] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1e426d] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Issuing..." : "Issue Certificate"}
      </button>

      {message && (
        <p className="text-xs font-medium text-emerald-700">
          {message}
        </p>
      )}

      {error && (
        <p className="max-w-48 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
