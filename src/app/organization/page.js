
import Link from "next/link";
import { requirePageRole } from "@/lib/auth/page-guard";
import prisma from "@/lib/prisma";

export const instant = false;

function formatDate(date) {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function StatusBadge({ status }) {
  const styles = {
    APPROVED: "bg-emerald-100 text-emerald-700",
    PENDING: "bg-amber-100 text-amber-700",
    REJECTED: "bg-red-100 text-red-700",
    SUSPENDED: "bg-slate-200 text-slate-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status || "UNKNOWN"}
    </span>
  );
}

function StatCard({ title, value, description, icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <p className="mt-3 text-3xl font-bold text-[#142d4e]">
            {value}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-50 text-xl font-bold text-teal-700">
          {icon}
        </div>
      </div>
    </div>
  );
}

export default async function OrganizationDashboard() {
  const user = await requirePageRole([
    "ORGANIZATION_ADMIN",
  ]);

  const organization = await prisma.organization.findUnique({
    where: {
      id: user.organizationId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      address: true,
      contactNo: true,
      website: true,
      status: true,
      createdAt: true,
      _count: {
        select: {
          requests: true,
          events: true,
          certificates: true,
        },
      },
    },
  });

  if (!organization) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#142d4e]">
            Organization Not Found
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Your account is not currently connected to an organization.
            Please contact the Platform Administrator.
          </p>

          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="mt-6 rounded-lg bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white"
            >
              Sign Out
            </button>
          </form>
        </div>
      </div>
    );
  }

  const totalRequests = organization._count.requests;
  const totalEvents = organization._count.events;
  const totalCertificates = organization._count.certificates;

  const initials = organization.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 flex w-64 flex-col bg-[#142d4e] text-white">

        <div className="border-b border-white/10 px-6 py-6">
          <h1 className="text-lg font-bold tracking-wide">
            CERTCHAIN
          </h1>

          <p className="mt-1 text-xs text-slate-300">
            Organization Portal
          </p>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Organization Menu
          </p>

          <nav className="space-y-1">

            <Link
              href="/organization"
              className="flex items-center gap-3 rounded-lg bg-teal-500 px-3 py-3 text-sm font-semibold text-white"
            >
              <span>▦</span>
              Dashboard
            </Link>

            <Link
              href="/organization/profile"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              <span>▣</span>
              Organization Profile
            </Link>

            <Link
              href="/organization/requests"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              <span>▤</span>
              Good Moral Requests
            </Link>

            <Link
              href="/organization/events"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              <span>◷</span>
              Event Management
            </Link>

            <Link
              href="/organization/certificates"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              <span>▧</span>
              Certificates
            </Link>

            <Link
              href="/organization/users"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              <span>♙</span>
              User Management
            </Link>

          </nav>
        </div>

        <div className="mt-auto border-t border-white/10 p-4">

          <div className="mb-4 px-3">
            <p className="text-sm font-semibold">
              {user.fullName}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Organization Administrator
            </p>
          </div>

          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="w-full rounded-lg px-3 py-3 text-left text-sm text-slate-300 transition hover:bg-red-500/20 hover:text-white"
            >
              ↪ Sign Out
            </button>
          </form>

        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 min-h-screen flex-1">

        {/* Header */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-8 py-5">

          <div>
            <h2 className="text-xl font-bold text-[#142d4e]">
              Organization Dashboard
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Manage your organization's certificate activities.
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 font-bold text-teal-700">
            {initials || "OR"}
          </div>

        </header>

        <div className="space-y-6 p-8">

          {/* Welcome */}
          <section className="rounded-xl bg-[#142d4e] p-7 text-white shadow-sm">

            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">

              <div>
                <p className="text-sm text-teal-200">
                  Welcome back, {user.fullName}
                </p>

                <h3 className="mt-2 text-2xl font-bold">
                  {organization.name}
                </h3>

                <p className="mt-2 text-sm text-slate-300">
                  Organization Dashboard
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs uppercase tracking-wide text-slate-300">
                  Organization Status
                </p>

                <StatusBadge status={organization.status} />
              </div>

            </div>

          </section>

          {/* Organization Details */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="mb-5">
              <h3 className="font-bold text-[#142d4e]">
                Organization Information
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Your registered organization details.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  Organization Name
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-700">
                  {organization.name}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  Organization Email
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-700">
                  {organization.email}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  Contact Number
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-700">
                  {organization.contactNo || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  Website
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-700">
                  {organization.website || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  Address
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-700">
                  {organization.address || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  Registration Date
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-700">
                  {formatDate(organization.createdAt)}
                </p>
              </div>

            </div>

          </section>

          {/* Statistics */}
          <section>

            <div className="mb-4">
              <h3 className="font-bold text-[#142d4e]">
                Organization Overview
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Summary of your organization's records.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

              <StatCard
                title="Good Moral Requests"
                value={totalRequests}
                description="Total submitted requests"
                icon="▤"
              />

              <StatCard
                title="Events Managed"
                value={totalEvents}
                description="Total organization events"
                icon="◷"
              />

              <StatCard
                title="Certificates"
                value={totalCertificates}
                description="Total issued certificates"
                icon="▧"
              />

            </div>

          </section>

          {/* Quick Actions */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

            <h3 className="font-bold text-[#142d4e]">
              Quick Access
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Access your organization's main functions.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">

              <Link
                href="/organization/requests"
                className="rounded-lg border border-slate-200 p-5 transition hover:border-teal-400 hover:bg-teal-50"
              >
                <p className="font-semibold text-[#142d4e]">
                  Good Moral Requests
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Review and manage certificate requests.
                </p>
              </Link>

              <Link
                href="/organization/events"
                className="rounded-lg border border-slate-200 p-5 transition hover:border-teal-400 hover:bg-teal-50"
              >
                <p className="font-semibold text-[#142d4e]">
                  Event Management
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Create and manage organization events.
                </p>
              </Link>

              <Link
                href="/organization/certificates"
                className="rounded-lg border border-slate-200 p-5 transition hover:border-teal-400 hover:bg-teal-50"
              >
                <p className="font-semibold text-[#142d4e]">
                  Certificates
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  View your organization's certificates.
                </p>
              </Link>

            </div>

          </section>

        </div>
      </main>

    </div>
  );
}
