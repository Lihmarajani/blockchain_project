
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import prisma from "@/lib/prisma";
import {
  requireRole,
  USER_ROLES,
} from "@/lib/auth/authorization";
export const instant = false;
function formatDate(date) {
  if (!date) return "—";

  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

function SummaryCard({ title, value, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">
        {title}
      </p>

      <p className="mt-3 text-3xl font-bold text-[#142d4e]">
        {value.toLocaleString()}
      </p>

      <p className="mt-2 text-xs text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default async function ReportsPage({ searchParams }) {
  const cookieStore = await cookies();
  const token = cookieStore.get("cert_session")?.value;

  const authentication = await requireRole(token, [
    USER_ROLES.PLATFORM_ADMIN,
    USER_ROLES.ORGANIZATION_ADMIN,
    USER_ROLES.ISSUING_OFFICER,
  ]);

  if (!authentication.authorized) {
    if (authentication.status === 401) {
      redirect("/login");
    }

    redirect("/unauthorized");
  }

  const user = authentication.user;
  const params = await searchParams;

  const startDateValue = params?.startDate || "";
  const endDateValue = params?.endDate || "";
  const type = params?.type || "";
  const status = params?.status || "";

  const isPlatformAdmin =
    user.role === USER_ROLES.PLATFORM_ADMIN;

  const selectedOrganizationId = isPlatformAdmin
    ? params?.organizationId || ""
    : user.organizationId;

  const organizations = isPlatformAdmin
    ? await prisma.organization.findMany({
        orderBy: {
          name: "asc",
        },
        select: {
          id: true,
          name: true,
        },
      })
    : [];

  const startDate = startDateValue
    ? new Date(`${startDateValue}T00:00:00`)
    : null;

  const endDate = endDateValue
    ? new Date(`${endDateValue}T00:00:00`)
    : null;

  const validDates =
    (!startDateValue ||
      (startDate && !Number.isNaN(startDate.getTime()))) &&
    (!endDateValue ||
      (endDate && !Number.isNaN(endDate.getTime()))) &&
    (!startDate || !endDate || startDate <= endDate);

  const validType = [
    "",
    "GOOD_MORAL",
    "EVENT_PARTICIPATION",
  ].includes(type);

  const validStatus = [
    "",
    "ACTIVE",
    "REVOKED",
  ].includes(status);

  const validOrganization =
    !isPlatformAdmin ||
    !selectedOrganizationId ||
    organizations.some(
      (organization) =>
        organization.id === selectedOrganizationId
    );

  if (
    !validDates ||
    !validType ||
    !validStatus ||
    !validOrganization
  ) {
    redirect("/reports");
  }

  const endDateExclusive = endDate
    ? new Date(
        endDate.getFullYear(),
        endDate.getMonth(),
        endDate.getDate() + 1
      )
    : null;

  // Certificate issuance date filter.
  const dateFilter =
    startDate || endDate
      ? {
          issuedAt: {
            ...(startDate ? { gte: startDate } : {}),
            ...(endDateExclusive
              ? { lt: endDateExclusive }
              : {}),
          },
        }
      : {};

  // Certificate report filters.
  const certificateWhere = {
    ...(selectedOrganizationId
      ? {
          organizationId: selectedOrganizationId,
        }
      : {}),
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
    ...dateFilter,
  };

  // Verification activity date filter.
  const verificationWhere = {
    ...(selectedOrganizationId
      ? {
          certificate: {
            organizationId: selectedOrganizationId,
          },
        }
      : {}),
    ...(startDate || endDateExclusive
      ? {
          verifiedAt: {
            ...(startDate ? { gte: startDate } : {}),
            ...(endDateExclusive
              ? { lt: endDateExclusive }
              : {}),
          },
        }
      : {}),
  };

  // Blockchain transaction date filter.
  const blockchainWhere = {
    ...(selectedOrganizationId
      ? {
          certificate: {
            organizationId: selectedOrganizationId,
          },
        }
      : {}),
    ...(startDate || endDateExclusive
      ? {
          createdAt: {
            ...(startDate ? { gte: startDate } : {}),
            ...(endDateExclusive
              ? { lt: endDateExclusive }
              : {}),
          },
        }
      : {}),
  };

  const [
    totalCertificates,
    goodMoralCertificates,
    eventCertificates,
    activeCertificates,
    revokedCertificates,
    validVerifications,
    revokedVerifications,
    invalidVerifications,
    issuedBlockchainRecords,
    revokedBlockchainRecords,
    recentCertificates,
    selectedOrganization,
  ] = await Promise.all([
    prisma.certificate.count({
      where: certificateWhere,
    }),

    prisma.certificate.count({
      where: {
        ...certificateWhere,
        type: "GOOD_MORAL",
      },
    }),

    prisma.certificate.count({
      where: {
        ...certificateWhere,
        type: "EVENT_PARTICIPATION",
      },
    }),

    prisma.certificate.count({
      where: {
        ...certificateWhere,
        status: "ACTIVE",
      },
    }),

    prisma.certificate.count({
      where: {
        ...certificateWhere,
        status: "REVOKED",
      },
    }),

    prisma.verificationLog.count({
      where: {
        ...verificationWhere,
        result: "VALID",
      },
    }),

    prisma.verificationLog.count({
      where: {
        ...verificationWhere,
        result: "REVOKED",
      },
    }),

    prisma.verificationLog.count({
      where: {
        ...verificationWhere,
        result: "INVALID",
      },
    }),

    prisma.blockchainRecord.count({
      where: {
        ...blockchainWhere,
        action: "ISSUED",
      },
    }),

    prisma.blockchainRecord.count({
      where: {
        ...blockchainWhere,
        action: "REVOKED",
      },
    }),

    prisma.certificate.findMany({
      where: certificateWhere,
      orderBy: {
        issuedAt: "desc",
      },
      take: 10,
      select: {
        id: true,
        certificateNumber: true,
        type: true,
        status: true,
        issuedAt: true,
        organization: {
          select: {
            name: true,
          },
        },
        holder: {
          select: {
            fullName: true,
          },
        },
      },
    }),

    selectedOrganizationId
      ? prisma.organization.findUnique({
          where: {
            id: selectedOrganizationId,
          },
          select: {
            name: true,
          },
        })
      : null,
  ]);

  const totalVerifications =
    validVerifications +
    revokedVerifications +
    invalidVerifications;

  const totalBlockchainRecords =
    issuedBlockchainRecords +
    revokedBlockchainRecords;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <Link
              href={
                user.role === USER_ROLES.PLATFORM_ADMIN
                  ? "/"
                  : "/organization"
              }
              className="text-sm font-medium text-teal-700 hover:underline"
            >
              ← Back to Dashboard
            </Link>

            <h1 className="mt-3 text-2xl font-bold text-[#142d4e]">
              Reports and Analytics
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Certificate issuance, verification, and blockchain activity.
            </p>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
            {isPlatformAdmin
              ? "Platform Administrator"
              : user.role === USER_ROLES.ORGANIZATION_ADMIN
                ? "Organization Administrator"
                : "Issuing Officer"}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-6 py-8">

        {/* Report Filters */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-[#142d4e]">
              Report Filters
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Filter records by issuance date, certificate type, status, or organization.
            </p>
          </div>

          <form
            action="/reports"
            method="GET"
            className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label
                htmlFor="startDate"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Start Date
              </label>

              <input
                id="startDate"
                name="startDate"
                type="date"
                defaultValue={startDateValue}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="endDate"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                End Date
              </label>

              <input
                id="endDate"
                name="endDate"
                type="date"
                defaultValue={endDateValue}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="type"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Certificate Type
              </label>

              <select
                id="type"
                name="type"
                defaultValue={type}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">All Types</option>
                <option value="GOOD_MORAL">
                  Good Moral
                </option>
                <option value="EVENT_PARTICIPATION">
                  Event Participation
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="status"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Certificate Status
              </label>

              <select
                id="status"
                name="status"
                defaultValue={status}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="REVOKED">Revoked</option>
              </select>
            </div>

            {isPlatformAdmin && (
              <div>
                <label
                  htmlFor="organizationId"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Organization
                </label>

                <select
                  id="organizationId"
                  name="organizationId"
                  defaultValue={selectedOrganizationId}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">
                    All Organizations
                  </option>

                  {organizations.map((organization) => (
                    <option
                      key={organization.id}
                      value={organization.id}
                    >
                      {organization.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-end gap-3">
              <button
                type="submit"
                className="rounded-lg bg-[#142d4e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1d416b]"
              >
                Apply Filters
              </button>

              <Link
                href="/reports"
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Clear
              </Link>
            </div>
          </form>
        </section>

        {/* Certificate Summary */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-[#142d4e]">
              {selectedOrganization
                ? `${selectedOrganization.name} Summary`
                : "System Summary"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Certificate totals are based on issuance date and selected filters.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SummaryCard
              title="Total Certificates"
              value={totalCertificates}
              description="Certificates issued"
            />

            <SummaryCard
              title="Good Moral Certificates"
              value={goodMoralCertificates}
              description="Good Moral certificate records"
            />

            <SummaryCard
              title="Event Participation"
              value={eventCertificates}
              description="Event participation certificate records"
            />

            <SummaryCard
              title="Active Certificates"
              value={activeCertificates}
              description="Currently marked active"
            />

            <SummaryCard
              title="Revoked Certificates"
              value={revokedCertificates}
              description="Currently marked revoked"
            />
          </div>
        </section>

        {/* Verification Summary */}
        <section>
          <h2 className="mb-4 text-lg font-bold text-[#142d4e]">
            Verification Summary
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              title="Total Attempts"
              value={totalVerifications}
              description="Recorded verification attempts"
            />

            <SummaryCard
              title="Valid"
              value={validVerifications}
              description="Successful verification results"
            />

            <SummaryCard
              title="Revoked"
              value={revokedVerifications}
              description="Verification attempts on revoked certificates"
            />

            <SummaryCard
              title="Invalid"
              value={invalidVerifications}
              description="Invalid or unregistered identifiers"
            />
          </div>
        </section>

        {/* Blockchain Summary */}
        <section>
          <h2 className="mb-4 text-lg font-bold text-[#142d4e]">
            Blockchain Summary
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <SummaryCard
              title="Total Transactions"
              value={totalBlockchainRecords}
              description="Recorded successful blockchain transactions"
            />

            <SummaryCard
              title="Issuance Transactions"
              value={issuedBlockchainRecords}
              description="Certificate registration transactions"
            />

            <SummaryCard
              title="Revocation Transactions"
              value={revokedBlockchainRecords}
              description="Certificate revocation transactions"
            />
          </div>
        </section>

        {/* Recent Certificates */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-[#142d4e]">
              Recent Certificates
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              The ten most recently issued certificates matching your filters.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-100 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-5 py-4">
                    Certificate Number
                  </th>

                  <th className="px-5 py-4">
                    Holder
                  </th>

                  {isPlatformAdmin && (
                    <th className="px-5 py-4">
                      Organization
                    </th>
                  )}

                  <th className="px-5 py-4">
                    Type
                  </th>

                  <th className="px-5 py-4">
                    Status
                  </th>

                  <th className="px-5 py-4">
                    Issued At
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {recentCertificates.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isPlatformAdmin ? 6 : 5}
                      className="px-5 py-10 text-center text-slate-500"
                    >
                      No certificate records found.
                    </td>
                  </tr>
                ) : (
                  recentCertificates.map((certificate) => (
                    <tr key={certificate.id}>
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#142d4e]">
                        {certificate.certificateNumber}
                      </td>

                      <td className="px-5 py-4 text-slate-700">
                        {certificate.holder.fullName}
                      </td>

                      {isPlatformAdmin && (
                        <td className="px-5 py-4 text-slate-700">
                          {certificate.organization.name}
                        </td>
                      )}

                      <td className="px-5 py-4 text-slate-600">
                        {certificate.type === "GOOD_MORAL"
                          ? "Good Moral"
                          : "Event Participation"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            certificate.status === "ACTIVE"
                              ? "bg-teal-50 text-teal-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {certificate.status}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {formatDate(certificate.issuedAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
