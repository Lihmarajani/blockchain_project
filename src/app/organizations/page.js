
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const STATUS_OPTIONS = [
  "ALL",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
];

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getStatusStyle(status) {
  switch (status) {
    case "APPROVED":
      return "bg-emerald-50 text-emerald-700";

    case "PENDING":
      return "bg-amber-50 text-amber-700";

    case "REJECTED":
      return "bg-red-50 text-red-700";

    case "SUSPENDED":
      return "bg-slate-100 text-slate-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
}

function getOrganizationAdmin(organization) {
  if (organization.users && Array.isArray(organization.users)) {
    const admin = organization.users.find(
      (user) => user.role === "ORGANIZATION_ADMIN"
    );

    if (admin) return admin.fullName || admin.email;
  }

  if (organization.admin) {
    return (
      organization.admin.fullName ||
      organization.admin.email ||
      "Not available"
    );
  }

  return "Not available";
}

export default function OrganizationsPage() {
  const router = useRouter();

  const [organizations, setOrganizations] = useState([]);
  const [counts, setCounts] = useState({});
  const [currentUser, setCurrentUser] = useState(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);

  const [totalPages, setTotalPages] = useState(1);
  const [totalOrganizations, setTotalOrganizations] = useState(0);

  const [loading, setLoading] = useState(true);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [confirmAction, setConfirmAction] = useState(null);

  const fetchOrganizations = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search,
        status,
        page: String(page),
        limit: "10",
      });

      const response = await fetch(
        `/api/organizations?${params.toString()}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to retrieve organizations."
        );
      }

      const organizationList = Array.isArray(data.organizations)
        ? data.organizations
        : [];

      setOrganizations(organizationList);

      const returnedCounts = data.counts || data.statistics || {};
      setCounts(returnedCounts);

      const pagination = data.pagination || {};

      setTotalPages(
        Math.max(
          1,
          Number(
            pagination.totalPages ??
            data.totalPages ??
            1
          )
        )
      );

      setTotalOrganizations(
        Number(
          pagination.total ??
          pagination.totalItems ??
          data.total ??
          organizationList.length
        )
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setOrganizations([]);
    } finally {
      setLoading(false);
    }
  }, [search, status, page]);

  useEffect(() => {
    let active = true;

    async function checkAuthentication() {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        const data = await response.json();

        if (!active) return;

        if (
          !response.ok ||
          !data.authenticated ||
          data.user?.role !== "PLATFORM_ADMIN"
        ) {
          router.replace("/login");
          return;
        }

        setCurrentUser(data.user);
        setCheckingAuth(false);
      } catch {
        if (active) {
          router.replace("/login");
        }
      }
    }

    checkAuthentication();

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (checkingAuth || !currentUser) return;

    fetchOrganizations();
  }, [checkingAuth, currentUser, fetchOrganizations]);

  async function updateOrganizationStatus(id, newStatus) {
    setUpdatingId(id);
    setError("");
    setSuccess("");
    setConfirmAction(null);

    try {
      const response = await fetch(
        `/api/organizations/${id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update organization status."
        );
      }

      setSuccess(
        data.message || "Organization status updated successfully."
      );

      await fetchOrganizations();
    } catch (err) {
      setError(err.message || "Unable to update organization.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  function handleSearchChange(value) {
    setSearch(value);
    setPage(1);
  }

  function handleStatusChange(value) {
    setStatus(value);
    setPage(1);
  }

  const pendingCount = Number(
    counts.PENDING ?? counts.pending ?? 0
  );

  const approvedCount = Number(
    counts.APPROVED ?? counts.approved ?? 0
  );

  const rejectedCount = Number(
    counts.REJECTED ?? counts.rejected ?? 0
  );

  const suspendedCount = Number(
    counts.SUSPENDED ?? counts.suspended ?? 0
  );

  const totalCount = Number(
    counts.total ?? counts.ALL ?? totalOrganizations
  );

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm font-medium text-slate-500">
          Checking administrator access...
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 flex w-64 flex-col bg-[#142d4e] text-white">

        <div className="border-b border-white/10 px-6 py-6">
          <h1 className="text-lg font-bold tracking-wide">
            CERTCHAIN
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Certificate Issuance Network
          </p>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Main Menu
          </p>

          <nav className="space-y-1">
            <a
              href="/"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <span>▦</span>
              Dashboard
            </a>

            <a
              href="/organizations"
              className="flex items-center gap-3 rounded-lg bg-teal-500 px-3 py-3 text-sm font-semibold text-white"
            >
              <span>▣</span>
              Organizations
            </a>

            <a
              href="#"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              <span>▤</span>
              Certificates
            </a>

            <a
              href="#"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              <span>⌕</span>
              Verification Records
            </a>

            <a
              href="#"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              <span>◈</span>
              Blockchain Network
            </a>

            <a
              href="#"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              <span>♙</span>
              User Management
            </a>

            <a
              href="#"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              <span>▥</span>
              Reports
            </a>
          </nav>
        </div>

        <div className="mt-auto border-t border-white/10 p-4">
          <div className="mb-4 px-3">
            <p className="text-sm font-semibold">
              {currentUser?.fullName || "Platform Administrator"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Platform Administrator
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="w-full rounded-lg px-3 py-3 text-left text-sm text-slate-300 transition hover:bg-red-500/20 hover:text-white"
          >
            ↪ Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 min-h-screen flex-1">

        {/* Header */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-8 py-5">
          <div>
            <h2 className="text-xl font-bold text-[#142d4e]">
              Organization Management
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage organization registrations and account status.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 font-bold text-teal-700">
              {currentUser?.fullName
                ? currentUser.fullName
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()
                : "PA"}
            </div>
          </div>
        </header>

        <div className="space-y-6 p-8">

          {/* Page Introduction */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold text-[#142d4e]">
                Registered Organizations
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Review, approve, reject, and suspend organizations.
              </p>
            </div>

            <a
              href="/register-organization"
              className="inline-flex items-center justify-center rounded-lg bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1c416b]"
            >
              + Register Organization
            </a>
          </div>

          {/* Notifications */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {success}
            </div>
          )}

          {/* Statistics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <StatCard
              title="Total Organizations"
              value={totalCount}
              description="Registered organizations"
              color="blue"
            />

            <StatCard
              title="Pending"
              value={pendingCount}
              description="Awaiting review"
              color="amber"
            />

            <StatCard
              title="Approved"
              value={approvedCount}
              description="Authorized organizations"
              color="green"
            />

            <StatCard
              title="Other Statuses"
              value={rejectedCount + suspendedCount}
              description="Rejected or suspended"
              color="red"
            />

          </div>

          {/* Search and Filter */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h3 className="font-bold text-[#142d4e]">
                  Organization Records
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Search and filter registered organizations.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={search}
                  onChange={(event) =>
                    handleSearchChange(event.target.value)
                  }
                  placeholder="Search organization..."
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 sm:w-64"
                />

                <select
                  value={status}
                  onChange={(event) =>
                    handleStatusChange(event.target.value)
                  }
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-teal-500"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option === "ALL"
                        ? "All Statuses"
                        : option.charAt(0) +
                          option.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] border-collapse text-left">

                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-4 font-semibold">
                      Organization
                    </th>
                    <th className="px-4 py-4 font-semibold">
                      Administrator
                    </th>
                    <th className="px-4 py-4 font-semibold">
                      Contact
                    </th>
                    <th className="px-4 py-4 font-semibold">
                      Date Registered
                    </th>
                    <th className="px-4 py-4 font-semibold">
                      Status
                    </th>
                    <th className="px-4 py-4 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        colSpan="6"
                        className="px-4 py-12 text-center text-sm text-slate-500"
                      >
                        Loading organizations...
                      </td>
                    </tr>
                  ) : organizations.length === 0 ? (
                    <tr>
                      <td
                        colSpan="6"
                        className="px-4 py-12 text-center text-sm text-slate-500"
                      >
                        No organizations found.
                      </td>
                    </tr>
                  ) : (
                    organizations.map((organization) => (
                      <tr
                        key={organization.id}
                        className="border-b border-slate-100 transition hover:bg-slate-50"
                      >
                        <td className="px-4 py-4">
                          <p className="font-semibold text-[#142d4e]">
                            {organization.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {organization.email}
                          </p>
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-600">
                          {getOrganizationAdmin(organization)}
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-600">
                          {organization.contactNo || "Not provided"}
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-600">
                          {formatDate(organization.createdAt)}
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                              organization.status
                            )}`}
                          >
                            {organization.status}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex justify-end gap-2">

                            {organization.status === "PENDING" && (
                              <>
                                <button
                                  disabled={updatingId === organization.id}
                                  onClick={() =>
                                    setConfirmAction({
                                      id: organization.id,
                                      name: organization.name,
                                      status: "APPROVED",
                                    })
                                  }
                                  className="rounded-md bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                                >
                                  Approve
                                </button>

                                <button
                                  disabled={updatingId === organization.id}
                                  onClick={() =>
                                    setConfirmAction({
                                      id: organization.id,
                                      name: organization.name,
                                      status: "REJECTED",
                                    })
                                  }
                                  className="rounded-md bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            {organization.status === "APPROVED" && (
                              <button
                                disabled={updatingId === organization.id}
                                onClick={() =>
                                  setConfirmAction({
                                    id: organization.id,
                                    name: organization.name,
                                    status: "SUSPENDED",
                                  })
                                }
                                className="rounded-md bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
                              >
                                Suspend
                              </button>
                            )}

                            {organization.status === "SUSPENDED" && (
                              <button
                                disabled={updatingId === organization.id}
                                onClick={() =>
                                  setConfirmAction({
                                    id: organization.id,
                                    name: organization.name,
                                    status: "APPROVED",
                                  })
                                }
                                className="rounded-md bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                              >
                                Reactivate
                              </button>
                            )}

                            {organization.status === "REJECTED" && (
                              <span className="text-xs text-slate-400">
                                No available actions
                              </span>
                            )}

                            {updatingId === organization.id && (
                              <span className="self-center text-xs text-slate-400">
                                Updating...
                              </span>
                            )}

                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>

              </table>
            </div>

            {/* Pagination */}
            <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing {organizations.length} of {totalOrganizations} organizations
              </p>

              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="px-2 text-sm text-slate-600">
                  Page {page} of {totalPages}
                </span>

                <button
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>

          </section>

        </div>
      </main>

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">

            <h3 className="text-lg font-bold text-[#142d4e]">
              Confirm Organization Update
            </h3>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              Are you sure you want to change the status of{" "}
              <strong>{confirmAction.name}</strong> to{" "}
              <strong>
                {confirmAction.status}
              </strong>
              ?
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setConfirmAction(null)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                onClick={() =>
                  updateOrganizationStatus(
                    confirmAction.id,
                    confirmAction.status
                  )
                }
                className="rounded-lg bg-[#142d4e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1c416b]"
              >
                Confirm
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

function StatCard({ title, value, description, color }) {
  const colorStyles = {
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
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

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-lg text-lg font-bold ${colorStyles[color]}`}
        >
          {color === "blue"
            ? "▣"
            : color === "amber"
            ? "◷"
            : color === "green"
            ? "✓"
            : "!"}
        </div>
      </div>
    </div>
  );
}
