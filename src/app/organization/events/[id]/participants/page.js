
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageRole } from "@/lib/auth/page-guard";
import prisma from "@/lib/prisma";
import ParticipantManager from "./ParticipantManager";
import AttendanceActions from "./AttendanceActions";
import CertificateActions from "./CertificateActions";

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
    REGISTERED: "bg-amber-100 text-amber-700",
    PRESENT: "bg-emerald-100 text-emerald-700",
    ABSENT: "bg-red-100 text-red-700",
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

export default async function EventParticipantsPage({ params }) {
  const user = await requirePageRole(["ORGANIZATION_ADMIN"]);
  const { id } = await params;

  const event = await prisma.event.findFirst({
    where: {
      id,
      organizationId: user.organizationId,
    },
    include: {
      attendances: {
        include: {
          holder: {
            select: {
              id: true,
              fullName: true,
              email: true,
              status: true,
            },
          },
          confirmedBy: {
            select: {
              fullName: true,
            },
          },
          certificate: {
            select: {
              id: true,
              certificateNumber: true,
              status: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  if (!event) {
    notFound();
  }

  const participants = event.attendances;

  const totalParticipants = participants.length;

  const presentCount = participants.filter(
    (participant) => participant.status === "PRESENT"
  ).length;

  const absentCount = participants.filter(
    (participant) => participant.status === "ABSENT"
  ).length;

  const registeredCount = participants.filter(
    (participant) => participant.status === "REGISTERED"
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
              className="block rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              Dashboard
            </Link>

            <Link
              href="/organization/requests"
              className="block rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              Good Moral Requests
            </Link>

            <Link
              href="/organization/events"
              className="block rounded-lg bg-teal-500 px-3 py-3 text-sm font-semibold text-white"
            >
              Event Management
            </Link>
          </nav>
        </div>

        <div className="mt-auto border-t border-white/10 p-4">
          <div className="mb-4 px-3">
            <p className="text-sm font-semibold">{user.fullName}</p>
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
              Participant Management
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage event participants and attendance records.
            </p>
          </div>

          <Link
            href="/organization/events"
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Back to Events
          </Link>
        </header>

        <div className="space-y-6 p-8">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                  Event Information
                </p>

                <h3 className="mt-2 text-2xl font-bold text-[#142d4e]">
                  {event.title}
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  {event.description || "No event description provided."}
                </p>
              </div>

              <StatusBadge status={event.status} />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  Venue
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-700">
                  {event.venue}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  Start Date
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-700">
                  {formatDate(event.startsAt)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  End Date
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-700">
                  {formatDate(event.endsAt)}
                </p>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Participants"
              value={totalParticipants}
              description="All registered participants"
            />

            <StatCard
              title="Present"
              value={presentCount}
              description="Participants marked present"
            />

            <StatCard
              title="Absent"
              value={absentCount}
              description="Participants marked absent"
            />

            <StatCard
              title="Not Confirmed"
              value={registeredCount}
              description="Awaiting attendance confirmation"
            />
          </section>

          <ParticipantManager
            eventId={event.id}
            eventStatus={event.status}
          />

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-5">
              <h3 className="font-bold text-[#142d4e]">
                Participant Records
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                View participants, attendance information, and issued certificates.
              </p>
            </div>

            {participants.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <h4 className="font-semibold text-[#142d4e]">
                  No Participants Yet
                </h4>
                <p className="mt-2 text-sm text-slate-500">
                  No certificate holders have been registered for this event.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-4">Participant</th>
                      <th className="px-6 py-4">Email Address</th>
                      <th className="px-6 py-4">Account</th>
                      <th className="px-6 py-4">Attendance</th>
                      <th className="px-6 py-4">Confirmed By</th>
                      <th className="px-6 py-4">Confirmation Date</th>
                      <th className="px-6 py-4">Certificate</th>
                      <th className="px-6 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {participants.map((participant) => (
                      <tr
                        key={participant.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-6 py-4">
                          <p className="font-semibold text-[#142d4e]">
                            {participant.holder.fullName}
                          </p>
                        </td>

                        <td className="px-6 py-4 text-slate-600">
                          {participant.holder.email}
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`text-xs font-semibold ${
                              participant.holder.status === "ACTIVE"
                                ? "text-emerald-700"
                                : "text-amber-700"
                            }`}
                          >
                            {participant.holder.status === "ACTIVE"
                              ? "Active"
                              : "Pending Activation"}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <StatusBadge status={participant.status} />
                        </td>

                        <td className="px-6 py-4 text-slate-600">
                          {participant.confirmedBy?.fullName || "Not confirmed"}
                        </td>

                        <td className="px-6 py-4 text-slate-600">
                          {participant.confirmedAt
                            ? formatDate(participant.confirmedAt)
                            : "—"}
                        </td>

                        <td className="px-6 py-4">
                          {participant.certificate ? (
                            <div>
                              <span className="text-xs font-semibold text-emerald-700">
                                {participant.certificate.certificateNumber}
                              </span>
                              <p className="mt-1 text-xs text-slate-400">
                                {participant.certificate.status}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Not issued
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-3">
                            <AttendanceActions
                              eventId={event.id}
                              attendanceId={participant.id}
                              currentStatus={participant.status}
                              hasCertificate={Boolean(participant.certificate)}
                              eventStatus={event.status}
                            />

                            <CertificateActions
                              eventId={event.id}
                              attendanceId={participant.id}
                              attendanceStatus={participant.status}
                              eventStatus={event.status}
                              certificate={participant.certificate}
                            />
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
