
import Link from "next/link";
import { requirePageRole } from "@/lib/auth/page-guard";
import prisma from "@/lib/prisma";

export const instant = false;

function StatCard({ title, value, color }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className={`mt-3 text-3xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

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

export default async function HolderDashboardPage() {
  const user = await requirePageRole(["CERTIFICATE_HOLDER"]);

  const [
    totalRequests,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    totalCertificates,
    recentRequests,
  ] = await Promise.all([
    prisma.goodMoralRequest.count({
      where: { holderId: user.id },
    }),
    prisma.goodMoralRequest.count({
      where: { holderId: user.id, status: "PENDING" },
    }),
    prisma.goodMoralRequest.count({
      where: { holderId: user.id, status: "APPROVED" },
    }),
    prisma.goodMoralRequest.count({
      where: { holderId: user.id, status: "REJECTED" },
    }),
    prisma.certificate.count({
      where: { holderId: user.id },
    }),
    prisma.goodMoralRequest.findMany({
      where: { holderId: user.id },
      include: {
        organization: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-xl font-bold tracking-wide text-[#142d4e]">
              CERTCHAIN
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Certificate Holder Portal
            </p>
          </div>

          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-600"
            >
              Sign Out
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-6 py-10">
        <section>
          <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">
            Certificate Holder
          </p>

          <h2 className="mt-2 text-3xl font-bold text-[#142d4e]">
            Welcome, {user.fullName}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Manage your certificate requests and monitor their status.
          </p>
        </section>

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Requests"
            value={totalRequests}
            color="text-[#142d4e]"
          />
          <StatCard
            title="Pending"
            value={pendingRequests}
            color="text-amber-600"
          />
          <StatCard
            title="Approved"
            value={approvedRequests}
            color="text-emerald-600"
          />
          <StatCard
            title="Rejected"
            value={rejectedRequests}
            color="text-red-600"
          />
        </section>

        <section className="grid gap-5 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Issued Certificates
            </p>

            <p className="mt-3 text-3xl font-bold text-[#142d4e]">
              {totalCertificates}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Certificates issued to your account.
            </p>

            <Link
              href="/holder/certificates"
              className="mt-5 inline-flex rounded-lg bg-[#142d4e] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d416b]"
            >
              View My Certificates
            </Link>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Certificate Services
            </p>

            <h3 className="mt-3 text-xl font-bold text-[#142d4e]">
              Request a Good Moral Certificate
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Submit a request to an approved organization and monitor its
              processing status through your account.
            </p>

            <Link
              href="/holder/request"
              className="mt-5 inline-flex rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
            >
              Submit a Request
            </Link>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-bold text-[#142d4e]">
                Recent Requests
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Your five most recent Good Moral Certificate requests.
              </p>
            </div>

            <Link
              href="/holder/requests"
              className="text-sm font-semibold text-teal-700 hover:text-teal-800"
            >
              View All Requests
            </Link>
          </div>

          {recentRequests.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <h4 className="font-semibold text-slate-700">
                No requests found
              </h4>
              <p className="mt-2 text-sm text-slate-500">
                You have not submitted a Good Moral Certificate request yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">
                      Request Number
                    </th>
                    <th className="px-6 py-4 font-semibold">
                      Organization
                    </th>
                    <th className="px-6 py-4 font-semibold">
                      Date Submitted
                    </th>
                    <th className="px-6 py-4 font-semibold">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {recentRequests.map((request) => (
                    <tr key={request.id}>
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {request.requestNumber}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {request.organization.name}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {new Date(request.createdAt).toLocaleDateString(
                          "en-PH",
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          }
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge status={request.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="border-t border-slate-200 pt-6 text-center text-xs text-slate-400">
          Decentralized Digital Certificate Issuance and Verification Network
        </footer>
      </main>
    </div>
  );
}
