
import Link from "next/link";
import { requirePageRole } from "@/lib/auth/page-guard";
import prisma from "@/lib/prisma";
import ReviewActions from "./ReviewActions";

export const instant = false;

const PAGE_SIZE = 10;

function StatusBadge({ status }) {
  const styles = {
    PENDING: "bg-amber-100 text-amber-700",
    APPROVED: "bg-emerald-100 text-emerald-700",
    REJECTED: "bg-red-100 text-red-700",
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

function buildPageUrl(page, search, status) {
  const params = new URLSearchParams();

  if (search) params.set("search", search);
  if (status) params.set("status", status);
  params.set("page", String(page));

  return `/organization/requests?${params.toString()}`;
}

export default async function OrganizationRequestsPage({ searchParams }) {
  const user = await requirePageRole([
    "ORGANIZATION_ADMIN",
    "ISSUING_OFFICER",
  ]);

  const params = await searchParams;

  const search =
    typeof params?.search === "string" ? params.search.trim() : "";

  const selectedStatus =
    ["PENDING", "APPROVED", "REJECTED"].includes(params?.status)
      ? params.status
      : "";

  const requestedPage = Math.max(1, Number(params?.page) || 1);

  const where = {
    organizationId: user.organizationId,
    ...(selectedStatus && { status: selectedStatus }),
    ...(search && {
      OR: [
        { requestNumber: { contains: search } },
        { purpose: { contains: search } },
        { holder: { fullName: { contains: search } } },
        { holder: { email: { contains: search } } },
      ],
    }),
  };

  const [totalRequests, pendingCount, approvedCount, rejectedCount] =
    await Promise.all([
      prisma.goodMoralRequest.count({
        where: { organizationId: user.organizationId },
      }),
      prisma.goodMoralRequest.count({
        where: {
          organizationId: user.organizationId,
          status: "PENDING",
        },
      }),
      prisma.goodMoralRequest.count({
        where: {
          organizationId: user.organizationId,
          status: "APPROVED",
        },
      }),
      prisma.goodMoralRequest.count({
        where: {
          organizationId: user.organizationId,
          status: "REJECTED",
        },
      }),
    ]);

  const filteredCount = await prisma.goodMoralRequest.count({ where });
  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const requests = await prisma.goodMoralRequest.findMany({
    where,
    include: {
      holder: {
        select: {
          fullName: true,
          email: true,
        },
      },
      reviewedBy: {
        select: {
          fullName: true,
        },
      },
      certificate: {
        select: {
          id: true,
          certificateNumber: true,
          status: true,
          issuedAt: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <Link
              href="/organization"
              className="text-xl font-bold tracking-wide text-[#142d4e]"
            >
              CERTCHAIN
            </Link>
            <p className="mt-1 text-xs text-slate-500">
              Organization Request Management
            </p>
          </div>

          <Link
            href="/organization"
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-6 py-10">
        <section>
          <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">
            Certificate Management
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#142d4e]">
            Good Moral Certificate Requests
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Review and monitor certificate requests submitted to your organization.
          </p>
        </section>

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Total Requests",
              value: totalRequests,
              color: "text-[#142d4e]",
            },
            {
              title: "Pending",
              value: pendingCount,
              color: "text-amber-600",
            },
            {
              title: "Approved",
              value: approvedCount,
              color: "text-emerald-600",
            },
            {
              title: "Rejected",
              value: rejectedCount,
              color: "text-red-600",
            },
          ].map((stat) => (
            <div
              key={stat.title}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <p className="text-sm font-medium text-slate-500">
                {stat.title}
              </p>
              <p className={`mt-3 text-3xl font-bold ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="font-bold text-[#142d4e]">Request Records</h2>
            <p className="mt-1 text-sm text-slate-500">
              Search and filter requests received by your organization.
            </p>
          </div>

          <form
            action="/organization/requests"
            method="GET"
            className="flex flex-col gap-3 border-b border-slate-100 p-6 sm:flex-row"
          >
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Search request number, holder, or purpose..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />

            <select
              name="status"
              defaultValue={selectedStatus}
              className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <button
              type="submit"
              className="rounded-lg bg-[#142d4e] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1d416b]"
            >
              Apply Filters
            </button>

            <Link
              href="/organization/requests"
              className="rounded-lg border border-slate-300 px-6 py-3 text-center text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Clear
            </Link>
          </form>

          {requests.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <h3 className="font-semibold text-slate-700">
                No requests found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                No requests match your current search or status filter.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-6 py-4 font-semibold">
                        Request Number
                      </th>
                      <th className="px-6 py-4 font-semibold">
                        Certificate Holder
                      </th>
                      <th className="px-6 py-4 font-semibold">Purpose</th>
                      <th className="px-6 py-4 font-semibold">
                        Date Submitted
                      </th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                      <th className="px-6 py-4 font-semibold">
                        Certificate
                      </th>
                      <th className="px-6 py-4 font-semibold">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {requests.map((request) => (
                      <tr
                        key={request.id}
                        className="align-top hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-6 py-4 font-semibold text-[#142d4e]">
                          {request.requestNumber}
                        </td>

                        <td className="px-6 py-4">
                          <p className="font-medium text-slate-800">
                            {request.holder.fullName}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {request.holder.email}
                          </p>
                        </td>

                        <td className="max-w-xs px-6 py-4 text-slate-600">
                          <p className="line-clamp-2">{request.purpose}</p>
                        </td>

                        <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                          {new Date(request.createdAt).toLocaleDateString(
                            "en-PH",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            }
                          )}
                        </td>

                        <td className="whitespace-nowrap px-6 py-4">
                          <StatusBadge status={request.status} />

                          {request.reviewedBy && (
                            <div className="mt-2 text-xs text-slate-500">
                              <p>Reviewed by {request.reviewedBy.fullName}</p>
                              {request.reviewedAt && (
                                <p>
                                  {new Date(
                                    request.reviewedAt
                                  ).toLocaleDateString("en-PH", {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                  })}
                                </p>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="px-6 py-4">
                          {request.certificate ? (
                            <div className="space-y-2">
                              <p className="break-all text-xs font-semibold text-[#142d4e]">
                                {request.certificate.certificateNumber}
                              </p>

                              <span
                                className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                  request.certificate.status === "ACTIVE"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                {request.certificate.status}
                              </span>

                              <a
                                href={`/api/certificates/${encodeURIComponent(
                                  request.certificate.id
                                )}/pdf`}
                                className="block text-xs font-semibold text-teal-700 underline hover:text-teal-900"
                              >
                                Download PDF
                              </a>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Not issued
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <ReviewActions
                            request={{
                              id: request.id,
                              requestNumber: request.requestNumber,
                              purpose: request.purpose,
                              status: request.status,
                              remarks: request.remarks,
                              certificate: request.certificate
                                ? {
                                    id: request.certificate.id,
                                    certificateNumber:
                                      request.certificate.certificateNumber,
                                  }
                                : null,
                            }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col justify-between gap-4 border-t border-slate-200 px-6 py-5 sm:flex-row sm:items-center">
                <p className="text-sm text-slate-500">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, filteredCount)} of{" "}
                  {filteredCount} requests
                </p>

                <div className="flex items-center gap-2">
                  {currentPage > 1 && (
                    <Link
                      href={buildPageUrl(
                        currentPage - 1,
                        search,
                        selectedStatus
                      )}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Previous
                    </Link>
                  )}

                  <span className="px-3 text-sm text-slate-600">
                    Page {currentPage} of {totalPages}
                  </span>

                  {currentPage < totalPages && (
                    <Link
                      href={buildPageUrl(
                        currentPage + 1,
                        search,
                        selectedStatus
                      )}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Next
                    </Link>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
