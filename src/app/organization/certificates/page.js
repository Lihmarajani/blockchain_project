
import Link from "next/link";
import { requirePageRole } from "@/lib/auth/page-guard";
import prisma from "@/lib/prisma";
import RevokeCertificateButton from "./RevokeCertificateButton";

export const instant = false;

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

  const start = formatDate(startsAt);

  if (!endsAt) return start;

  const end = formatDate(endsAt);

  return start === end ? start : `${start} – ${end}`;
}

function StatusBadge({ status }) {
  const styles = {
    ACTIVE: "bg-emerald-100 text-emerald-700",
    REVOKED: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

function CertificateTypeLabel({ type }) {
  if (type === "EVENT_PARTICIPATION") {
    return "Event Participation Certificate";
  }

  return "Good Moral Certificate";
}

export default async function OrganizationCertificatesPage() {
  const user = await requirePageRole([
    "ORGANIZATION_ADMIN",
    "ISSUING_OFFICER",
  ]);

  const certificates = await prisma.certificate.findMany({
    where: {
      organizationId: user.organizationId,
    },
    select: {
      id: true,
      certificateNumber: true,
      type: true,
      status: true,
      issuedAt: true,
      revokedAt: true,
      revokedReason: true,
      holder: {
        select: {
          fullName: true,
        },
      },
      issuer: {
        select: {
          fullName: true,
        },
      },
      goodMoralRequest: {
        select: {
          purpose: true,
        },
      },
      attendance: {
        select: {
          event: {
            select: {
              title: true,
              venue: true,
              startsAt: true,
              endsAt: true,
            },
          },
        },
      },
    },
    orderBy: {
      issuedAt: "desc",
    },
  });

  const activeCount = certificates.filter(
    (certificate) => certificate.status === "ACTIVE"
  ).length;

  const revokedCount = certificates.filter(
    (certificate) => certificate.status === "REVOKED"
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <Link
              href="/organization"
              className="text-sm font-semibold text-teal-700 hover:text-teal-800"
            >
              ← Organization Dashboard
            </Link>

            <h1 className="mt-3 text-2xl font-bold text-[#142d4e]">
              Certificate Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              View certificates issued by your organization and manage
              their status.
            </p>
          </div>

          <span className="rounded-lg bg-[#142d4e] px-4 py-2 text-sm font-semibold text-white">
            {user.fullName}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              Total Certificates
            </p>
            <p className="mt-2 text-3xl font-bold text-[#142d4e]">
              {certificates.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              Active Certificates
            </p>
            <p className="mt-2 text-3xl font-bold text-emerald-700">
              {activeCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              Revoked Certificates
            </p>
            <p className="mt-2 text-3xl font-bold text-red-700">
              {revokedCount}
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="font-bold text-[#142d4e]">
              Issued Certificates
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Certificates belonging to your organization.
            </p>
          </div>

          {certificates.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <h3 className="font-semibold text-slate-700">
                No Certificates Found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Certificates issued by your organization will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Certificate</th>
                    <th className="px-6 py-4">Holder</th>
                    <th className="px-6 py-4">Details</th>
                    <th className="px-6 py-4">Issued By</th>
                    <th className="px-6 py-4">Issue Date</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {certificates.map((certificate) => {
                    const event = certificate.attendance?.event;

                    return (
                      <tr key={certificate.id}>
                        <td className="px-6 py-5">
                          <p className="font-semibold text-[#142d4e]">
                            {certificate.certificateNumber}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            <CertificateTypeLabel type={certificate.type} />
                          </p>
                        </td>

                        <td className="px-6 py-5 font-medium text-slate-700">
                          {certificate.holder.fullName}
                        </td>

                        <td className="max-w-xs px-6 py-5">
                          {event ? (
                            <>
                              <p className="font-medium text-slate-700">
                                {event.title}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {event.venue}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {formatEventDate(
                                  event.startsAt,
                                  event.endsAt
                                )}
                              </p>
                            </>
                          ) : (
                            <p className="text-slate-600">
                              {certificate.goodMoralRequest?.purpose ||
                                "Good Moral Certificate"}
                            </p>
                          )}
                        </td>

                        <td className="px-6 py-5 text-slate-600">
                          {certificate.issuer.fullName}
                        </td>

                        <td className="px-6 py-5 text-slate-600">
                          {formatDate(certificate.issuedAt)}
                        </td>

                        <td className="px-6 py-5">
                          <StatusBadge status={certificate.status} />

                          {certificate.revokedAt && (
                            <p className="mt-2 text-xs text-slate-500">
                              Revoked: {formatDate(certificate.revokedAt)}
                            </p>
                          )}
                        </td>

                        <td className="px-6 py-5">
                          <div className="flex flex-col items-start gap-2">
                            <a
                              href={`/api/certificates/${certificate.id}/pdf`}
                              className="font-semibold text-teal-700 hover:text-teal-900"
                            >
                              Download PDF
                            </a>

                            {(certificate.status === "ACTIVE" ||
                              certificate.status === "REVOKED") && (
                              <RevokeCertificateButton
                                certificateId={certificate.id}
                                status={certificate.status}
                                revokedReason={certificate.revokedReason}
                              />
                            )}

                            {certificate.status === "REVOKED" && (
                              <div className="max-w-xs">
                                <p className="text-xs font-semibold text-red-700">
                                  Revocation Reason
                                </p>

                                <p className="mt-1 text-xs text-slate-600">
                                  {certificate.revokedReason ||
                                    "No reason recorded."}
                                </p>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
