
import Link from "next/link";
import { requirePageRole } from "@/lib/auth/page-guard";
import prisma from "@/lib/prisma";
import CreateEventForm from "./CreateEventForm";
import EventActions from "./EventActions";

export const instant = false;

function formatDate(date) {
  if (!date) return "Not scheduled";

  return new Date(date).toLocaleString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function StatusBadge({ status }) {
  const styles = {
    DRAFT: "bg-slate-100 text-slate-700",
    PUBLISHED: "bg-blue-100 text-blue-700",
    COMPLETED: "bg-emerald-100 text-emerald-700",
    CANCELLED: "bg-red-100 text-red-700",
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

function StatCard({ title, value, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-3 text-3xl font-bold text-[#142d4e]">{value}</p>
      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  );
}

export default async function OrganizationEventsPage() {
  const user = await requirePageRole(["ORGANIZATION_ADMIN"]);

  const organization = await prisma.organization.findUnique({
    where: { id: user.organizationId },
    select: { id: true, name: true },
  });

  if (!organization) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#142d4e]">
            Organization Not Found
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            Your account is not currently connected to an organization.
            Please contact the Platform Administrator.
          </p>

          <Link
            href="/organization"
            className="mt-6 inline-block rounded-lg bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const events = await prisma.event.findMany({
    where: { organizationId: organization.id },
    include: {
      _count: {
        select: {
          attendances: true,
        },
      },
    },
    orderBy: { startsAt: "desc" },
  });

  const totalEvents = events.length;

  const draftEvents = events.filter(
    (event) => event.status === "DRAFT"
  ).length;

  const publishedEvents = events.filter(
    (event) => event.status === "PUBLISHED"
  ).length;

  const completedEvents = events.filter(
    (event) => event.status === "COMPLETED"
  ).length;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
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
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              Dashboard
            </Link>

            <Link
              href="/organization/requests"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              Good Moral Requests
            </Link>

            <Link
              href="/organization/events"
              className="flex items-center gap-3 rounded-lg bg-teal-500 px-3 py-3 text-sm font-semibold text-white"
            >
              Event Management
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
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      <main className="ml-64 min-h-screen flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-8 py-5">
          <div>
            <h2 className="text-xl font-bold text-[#142d4e]">
              Event Management
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Create and manage your organization's events.
            </p>
          </div>

          <div className="rounded-full bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-700">
            {organization.name}
          </div>
        </header>

        <div className="space-y-6 p-8">
          <section>
            <div className="mb-5">
              <h3 className="text-lg font-bold text-[#142d4e]">
                Organization Events
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Create and monitor your organization's events and participants.
              </p>
            </div>

            <CreateEventForm />
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Events"
              value={totalEvents}
              description="All organization events"
            />

            <StatCard
              title="Draft Events"
              value={draftEvents}
              description="Events not yet published"
            />

            <StatCard
              title="Published Events"
              value={publishedEvents}
              description="Events available for participation"
            />

            <StatCard
              title="Completed Events"
              value={completedEvents}
              description="Events already completed"
            />
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-5">
              <h3 className="font-bold text-[#142d4e]">
                Event Records
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                All events registered under {organization.name}.
              </p>
            </div>

            {events.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <h4 className="font-semibold text-[#142d4e]">
                  No Events Found
                </h4>

                <p className="mt-2 text-sm text-slate-500">
                  Your organization has not created any events yet.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-4">Event Details</th>
                      <th className="px-6 py-4">Venue</th>
                      <th className="px-6 py-4">Schedule</th>
                      <th className="px-6 py-4">Participants</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {events.map((event) => (
                      <tr
                        key={event.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-6 py-4">
                          <p className="font-semibold text-[#142d4e]">
                            {event.title}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {event.description || "No description"}
                          </p>
                        </td>

                        <td className="px-6 py-4 text-slate-600">
                          {event.venue}
                        </td>

                        <td className="px-6 py-4 text-slate-600">
                          {formatDate(event.startsAt)}
                        </td>

                        <td className="px-6 py-4 font-semibold text-[#142d4e]">
                          {event._count.attendances}
                        </td>

                        <td className="px-6 py-4">
                          <StatusBadge status={event.status} />
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex flex-col items-start gap-2">
                            <Link
                              href={`/organization/events/${event.id}/participants`}
                              className="rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
                            >
                              Manage Participants
                            </Link>

                            <EventActions event={event} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
