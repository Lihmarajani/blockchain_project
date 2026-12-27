
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";

function VerifyCertificateContent() {
  const params = useParams();
  const code = params?.code;

  const [verification, setVerification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!code) return;

    const controller = new AbortController();

    async function loadVerification() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/verify/${encodeURIComponent(code)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Verification failed.");
        }

        setVerification(result);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to verify certificate.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadVerification();

    return () => controller.abort();
  }, [code]);

  const result = verification?.result;
  const certificate = verification?.certificate;

  const statusStyles = {
    VALID: {
      background: "bg-emerald-50 border-emerald-200",
      text: "text-emerald-700",
      label: "Certificate Verified",
      icon: "✓",
    },
    REVOKED: {
      background: "bg-red-50 border-red-200",
      text: "text-red-700",
      label: "Certificate Revoked",
      icon: "!",
    },
    INVALID: {
      background: "bg-amber-50 border-amber-200",
      text: "text-amber-700",
      label: "Certificate Not Found",
      icon: "?",
    },
  };

  const status = statusStyles[result];

  function formatDate(date) {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  function formatDateRange(startsAt, endsAt) {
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

  function Detail({ label, value }) {
    if (!value) return null;

    return (
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="mt-1 break-words font-semibold text-slate-800">
          {value}
        </p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-wide text-[#142d4e]">
            CERTCHAIN
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Public Certificate Verification Portal
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-[#142d4e] px-6 py-7 text-center text-white">
            <h2 className="text-xl font-bold">
              Certificate Verification
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Verify the authenticity and current status of a digital certificate.
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {loading && (
              <div className="py-10 text-center">
                <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-[#142d4e]" />
                <p className="text-sm text-slate-500">
                  Verifying certificate...
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                {error}
              </div>
            )}

            {!loading && !error && status && (
              <div className={`rounded-xl border p-5 ${status.background}`}>
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl font-bold ${status.text}`}
                  >
                    {status.icon}
                  </span>

                  <div>
                    <h3 className={`font-bold ${status.text}`}>
                      {status.label}
                    </h3>
                    <p className={`mt-1 text-sm ${status.text}`}>
                      {verification.message || "Verification completed."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {!loading &&
              !error &&
              result === "VALID" &&
              certificate && (
                <div className="mt-7 space-y-6">
                  <div>
                    <h3 className="font-bold text-[#142d4e]">
                      Certificate Information
                    </h3>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <Detail
                        label="Certificate Number"
                        value={certificate.certificateNumber}
                      />

                      <Detail
                        label="Certificate Type"
                        value={
                          certificate.type === "GOOD_MORAL"
                            ? "Good Moral Certificate"
                            : "Event Participation Certificate"
                        }
                      />

                      <Detail
                        label="Certificate Holder"
                        value={certificate.holderName}
                      />

                      <Detail
                        label="Issuing Organization"
                        value={certificate.organizationName}
                      />

                      <Detail
                        label="Organization Address"
                        value={certificate.organizationAddress}
                      />

                      <Detail
                        label="Issued Date"
                        value={formatDate(certificate.issuedAt)}
                      />

                      <Detail
                        label="Issued By"
                        value={certificate.issuerName}
                      />
                    </div>
                  </div>

                  {certificate.type === "GOOD_MORAL" &&
                    certificate.purpose && (
                      <div className="border-t border-slate-200 pt-5">
                        <h3 className="font-bold text-[#142d4e]">
                          Certificate Purpose
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-700">
                          {certificate.purpose}
                        </p>
                      </div>
                    )}

                  {certificate.type === "EVENT_PARTICIPATION" && (
                    <div className="border-t border-slate-200 pt-5">
                      <h3 className="font-bold text-[#142d4e]">
                        Event Information
                      </h3>

                      {certificate.event ? (
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <Detail
                              label="Event Title"
                              value={certificate.event.title}
                            />
                          </div>

                          <Detail
                            label="Venue"
                            value={certificate.event.venue}
                          />

                          <Detail
                            label="Event Date"
                            value={formatDateRange(
                              certificate.event.startsAt,
                              certificate.event.endsAt
                            )}
                          />
                        </div>
                      ) : (
                        <p className="mt-2 text-sm text-slate-500">
                          Event information is currently unavailable.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

            {!loading &&
              !error &&
              result === "REVOKED" &&
              certificate && (
                <div className="mt-7 space-y-4">
                  <h3 className="font-bold text-[#142d4e]">
                    Revocation Information
                  </h3>

                  <p className="text-sm text-slate-600">
                    Certificate Number:{" "}
                    <strong>{certificate.certificateNumber}</strong>
                  </p>

                  <p className="text-sm text-slate-600">
                    Certificate Holder:{" "}
                    <strong>{certificate.holderName}</strong>
                  </p>

                  <p className="text-sm text-slate-600">
                    Certificate Type:{" "}
                    <strong>
                      {certificate.type === "GOOD_MORAL"
                        ? "Good Moral Certificate"
                        : "Event Participation Certificate"}
                    </strong>
                  </p>

                  <p className="text-sm text-slate-600">
                    Issuing Organization:{" "}
                    <strong>{certificate.organizationName}</strong>
                  </p>

                  <p className="text-sm text-slate-600">
                    Revocation Date:{" "}
                    <strong>{formatDate(certificate.revokedAt)}</strong>
                  </p>

                  {certificate.revokedReason && (
                    <p className="text-sm text-red-700">
                      Reason: {certificate.revokedReason}
                    </p>
                  )}
                </div>
              )}

            {!loading && !error && result === "INVALID" && (
              <div className="mt-7 text-center">
                <p className="text-sm text-slate-600">
                  No certificate information is available for this verification code.
                </p>
              </div>
            )}

            {!loading && !error && (
              <div className="mt-8 border-t border-slate-200 pt-5">
                <p className="text-xs text-slate-400">
                  Verification Code
                </p>
                <p className="mt-1 break-all font-mono text-xs text-slate-600">
                  {code}
                </p>
              </div>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Decentralized Digital Certificate Issuance and Verification Network
        </p>
      </div>
    </main>
  );
}

export default function VerifyCertificatePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50">
          <p className="text-sm text-slate-500">
            Loading verification page...
          </p>
        </main>
      }
    >
      <VerifyCertificateContent />
    </Suspense>
  );
}
