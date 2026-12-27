
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReviewActions({ request }) {
  const router = useRouter();

  const [expanded, setExpanded] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [processing, setProcessing] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [message, setMessage] = useState("");
  const [certificate, setCertificate] = useState(null);

  async function submitReview(decision) {
    const action = decision === "APPROVED" ? "approve" : "reject";

    if (
      !window.confirm(
        `Are you sure you want to ${action} this request? This decision cannot be changed afterward.`
      )
    ) {
      return;
    }

    setProcessing(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/requests/${encodeURIComponent(request.id)}/review`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            decision,
            remarks: remarks.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.message || "Unable to process this request.");
        return;
      }

      setMessage(result.message || "Request reviewed successfully.");
      router.refresh();
    } catch (error) {
      console.error("Request review error:", error);
      setMessage("A network error occurred. Please try again.");
    } finally {
      setProcessing(false);
    }
  }

  async function issueCertificate() {
    if (
      !window.confirm(
        "Are you sure you want to issue a Good Moral Certificate for this approved request?"
      )
    ) {
      return;
    }

    setIssuing(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/requests/${encodeURIComponent(request.id)}/issue`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.message || "Unable to issue the certificate.");
        return;
      }

      setCertificate(result.certificate);
      setMessage(result.message || "Certificate issued successfully.");

      router.refresh();
    } catch (error) {
      console.error("Certificate issuance error:", error);
      setMessage("A network error occurred. Please try again.");
    } finally {
      setIssuing(false);
    }
  }

  return (
    <div className="min-w-44">
      <button
        type="button"
        onClick={() => {
          setExpanded(!expanded);
          setMessage("");
        }}
        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
      >
        {expanded ? "Hide Details" : "View Details"}
      </button>

      {expanded && (
        <div className="mt-3 w-72 space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">
              Request Number
            </p>
            <p className="mt-1 break-all text-sm font-semibold text-[#142d4e]">
              {request.requestNumber}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">
              Purpose
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
              {request.purpose}
            </p>
          </div>

          {request.remarks && (
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">
                Review Remarks
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                {request.remarks}
              </p>
            </div>
          )}

          {request.status === "PENDING" && (
            <>
              <div>
                <label
                  htmlFor={`remarks-${request.id}`}
                  className="block text-xs font-semibold text-slate-600"
                >
                  Review Remarks
                </label>

                <textarea
                  id={`remarks-${request.id}`}
                  value={remarks}
                  onChange={(event) => setRemarks(event.target.value)}
                  maxLength={2000}
                  rows={3}
                  placeholder="Enter remarks (optional)..."
                  disabled={processing}
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
                />

                <p className="mt-1 text-right text-xs text-slate-400">
                  {remarks.length}/2000
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => submitReview("APPROVED")}
                  disabled={processing}
                  className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {processing ? "Processing..." : "Approve"}
                </button>

                <button
                  type="button"
                  onClick={() => submitReview("REJECTED")}
                  disabled={processing}
                  className="flex-1 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {processing ? "Processing..." : "Reject"}
                </button>
              </div>
            </>
          )}

          {request.status === "APPROVED" && (
            <div className="border-t border-slate-200 pt-3">
              <p className="mb-2 text-xs font-semibold text-emerald-700">
                Request Approved
              </p>

              <button
                type="button"
                onClick={issueCertificate}
                disabled={issuing || Boolean(certificate)}
                className="w-full rounded-lg bg-[#142d4e] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1d426b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {issuing
                  ? "Issuing Certificate..."
                  : certificate
                    ? "Certificate Issued"
                    : "Issue Certificate"}
              </button>
            </div>
          )}

          {certificate && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-xs font-semibold text-emerald-800">
                Certificate Successfully Issued
              </p>

              <p className="mt-2 text-xs text-slate-600">
                Certificate Number
              </p>

              <p className="break-all text-sm font-bold text-[#142d4e]">
                {certificate.certificateNumber}
              </p>
            </div>
          )}

          {message && (
            <p className="text-xs text-slate-600" role="status">
              {message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
