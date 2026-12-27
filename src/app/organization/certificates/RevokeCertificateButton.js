
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RevokeCertificateButton({
  certificateId,
  status,
  revokedReason,
}) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isAlreadyRevoked = status === "REVOKED";

  async function handleSubmit() {
    const trimmedReason = isAlreadyRevoked
      ? revokedReason?.trim() ||
        "Previously revoked certificate blockchain synchronization."
      : reason.trim();

    if (trimmedReason.length < 10 || trimmedReason.length > 2000) {
      setError("The reason must contain 10 to 2,000 characters.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/certificates/${certificateId}/revoke`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reason: trimmedReason,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to complete the operation."
        );
      }

      setOpen(false);
      setReason("");
      setError("");

      router.refresh();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setError("");
        }}
        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
          isAlreadyRevoked
            ? "border-teal-200 text-teal-700 hover:bg-teal-50"
            : "border-red-200 text-red-700 hover:bg-red-50"
        }`}
      >
        {isAlreadyRevoked
          ? "Synchronize Blockchain"
          : "Revoke Certificate"}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-[#142d4e]">
              {isAlreadyRevoked
                ? "Synchronize Blockchain"
                : "Revoke Certificate"}
            </h2>

            {isAlreadyRevoked ? (
              <>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  This certificate is already marked as revoked in the
                  system. This operation will synchronize its revocation
                  status with the blockchain.
                </p>

                <div className="mt-4 rounded-lg bg-red-50 p-3">
                  <p className="text-xs font-semibold text-red-700">
                    Existing Revocation Reason
                  </p>

                  <p className="mt-1 text-sm text-red-800">
                    {revokedReason || "No reason recorded."}
                  </p>
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  This action will revoke the certificate in the system
                  and register its revocation on the blockchain.
                </p>

                <label
                  htmlFor={`revocation-reason-${certificateId}`}
                  className="mt-5 block text-sm font-semibold text-slate-700"
                >
                  Reason for Revocation
                </label>

                <textarea
                  id={`revocation-reason-${certificateId}`}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={2000}
                  rows={4}
                  placeholder="Enter the reason for revoking this certificate..."
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
                />

                <p className="mt-1 text-right text-xs text-slate-400">
                  {reason.trim().length}/2000 characters
                </p>
              </>
            )}

            {error && (
              <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setOpen(false);
                  setReason("");
                  setError("");
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                  isAlreadyRevoked
                    ? "bg-teal-700 hover:bg-teal-800"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {loading
                  ? "Processing..."
                  : isAlreadyRevoked
                    ? "Synchronize"
                    : "Confirm Revocation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
