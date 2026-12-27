
export const instant = false;

import { requirePageRole } from "@/lib/auth/page-guard";

const statistics = [
  {
    label: "Registered Organizations",
    value: "12",
    detail: "Participating organizations",
    icon: "🏢",
  },
  {
    label: "Certificates Issued",
    value: "1,284",
    detail: "Total certificates recorded",
    icon: "📄",
  },
  {
    label: "Pending Requests",
    value: "28",
    detail: "Awaiting review",
    icon: "⏳",
  },
  {
    label: "Revoked Certificates",
    value: "6",
    detail: "Revocation records",
    icon: "🚫",
  },
];

const recentCertificates = [
  {
    holder: "Maria Santos",
    certificate: "Good Moral Certificate",
    organization: "St. Jude College",
    date: "Dec 26, 2026",
    status: "Issued",
  },
  {
    holder: "John Reyes",
    certificate: "Event Participation",
    organization: "Metro Tech Institute",
    date: "Dec 25, 2026",
    status: "Issued",
  },
  {
    holder: "Angela Cruz",
    certificate: "Good Moral Certificate",
    organization: "St. Jude College",
    date: "Dec 25, 2026",
    status: "Pending",
  },
  {
    holder: "Daniel Garcia",
    certificate: "Event Participation",
    organization: "Community Training Center",
    date: "Dec 24, 2026",
    status: "Issued",
  },
];

const navigation = [
  { label: "Dashboard", icon: "▦", active: true },
  { label: "Organizations", icon: "🏢" },
  { label: "Certificates", icon: "▤" },
  { label: "Verification Records", icon: "✓" },
  { label: "Blockchain Network", icon: "◈" },
  { label: "User Management", icon: "♙" },
  { label: "Reports", icon: "▥", href: "/reports" },
];

export default async function Home() {
  // Protect this page and allow only Platform Administrators.
  const user = await requirePageRole(["PLATFORM_ADMIN"]);

  // Generate initials using the authenticated user's name.
  const initials = user.fullName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="min-h-screen lg:flex">
      {/* Sidebar */}
      <aside className="flex w-full flex-col bg-[#142d4e] text-white lg:fixed lg:inset-y-0 lg:w-64">
        <div className="border-b border-white/10 px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500 text-xl font-bold">
              DC
            </div>

            <div>
              <h1 className="text-sm font-bold tracking-wide">
                CERTIFICATE NETWORK
              </h1>

              <p className="mt-1 text-xs text-blue-200">
                Decentralized Platform
              </p>
            </div>
          </div>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-blue-300">
            Main Menu
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => (
              <a
                key={item.label}
                href={item.href || "#"}
                className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                  item.active
                    ? "bg-teal-600 font-semibold text-white"
                    : "text-blue-100 hover:bg-white/10"
                }`}
              >
                <span className="w-5 text-center text-base">
                  {item.icon}
                </span>

                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-white/10 p-5">
          <div className="rounded-xl bg-white/10 p-4">
            <p className="text-xs font-semibold text-teal-300">
              NETWORK STATUS
            </p>

            <div className="mt-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-green-400" />

              <span className="text-sm text-white">
                Local Development
              </span>
            </div>

            <p className="mt-2 text-xs text-blue-200">
              Prototype environment
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <section className="min-w-0 flex-1 lg:ml-64">
        {/* Top Header */}
        <header className="flex flex-col gap-4 border-b border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="text-xs font-medium text-slate-500">
              PLATFORM ADMINISTRATION
            </p>

            <h2 className="mt-1 text-xl font-bold text-[#142d4e]">
              Dashboard Overview
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              Notifications
            </button>

            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e0f2f1] font-bold text-teal-700">
                {initials}
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {user.fullName}
                </p>

                <p className="text-xs text-slate-500">
                  Platform Administrator
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Body */}
        <div className="p-5 sm:p-8">
          <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm text-slate-500">
                Welcome back, {user.fullName}
              </p>

              <h3 className="mt-1 text-2xl font-bold text-[#142d4e]">
                Platform Summary
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Overview of organizations and certificate activities.
              </p>
            </div>

            <p className="text-sm text-slate-500">
              December 26, 2026
            </p>
          </div>

          {/* Statistics */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statistics.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    {stat.label}
                  </p>

                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-lg">
                    {stat.icon}
                  </span>
                </div>

                <p className="mt-4 text-3xl font-bold text-[#142d4e]">
                  {stat.value}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  {stat.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Main Dashboard Sections */}
          <div className="mt-7 grid gap-6 xl:grid-cols-3">
            {/* Recent Certificates */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-2">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5">
                <div>
                  <h4 className="font-bold text-[#142d4e]">
                    Recent Certificate Activities
                  </h4>

                  <p className="mt-1 text-xs text-slate-500">
                    Latest certificate records across organizations
                  </p>
                </div>

                <button
                  type="button"
                  className="text-sm font-semibold text-teal-700 hover:text-teal-800"
                >
                  View All
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">
                        Certificate Holder
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Certificate
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Organization
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Date
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Status
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {recentCertificates.map((certificate) => (
                      <tr
                        key={`${certificate.holder}-${certificate.date}`}
                      >
                        <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
                          {certificate.holder}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {certificate.certificate}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {certificate.organization}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                          {certificate.date}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              certificate.status === "Issued"
                                ? "bg-green-50 text-green-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {certificate.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Network Information */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h4 className="font-bold text-[#142d4e]">
                Network Information
              </h4>

              <p className="mt-1 text-xs text-slate-500">
                Development environment overview
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <p className="text-xs text-slate-500">
                    Platform
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    Certificate Network
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Blockchain Status
                  </p>

                  <div className="mt-1 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />

                    <p className="text-sm font-semibold text-slate-800">
                      Not Connected
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Database
                  </p>

                  <div className="mt-1 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />

                    <p className="text-sm font-semibold text-slate-800">
                      Setup in Progress
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Platform Version
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    0.1.0 Development
                  </p>
                </div>
              </div>

              <div className="mt-7 rounded-lg bg-teal-50 p-4">
                <p className="text-sm font-semibold text-teal-800">
                  Development Notice
                </p>

                <p className="mt-1 text-xs leading-5 text-teal-700">
                  Dashboard information currently uses sample data.
                  Live network and certificate records will be
                  connected in later development stages.
                </p>
              </div>
            </div>
          </div>

          <footer className="mt-8 border-t border-slate-200 pt-5 text-center text-xs text-slate-500">
            Decentralized Digital Certificate Issuance and Verification
            Network

            <span className="mx-2">·</span>

            Development Version 0.1.0
          </footer>
        </div>
      </section>
    </main>
  );
}
