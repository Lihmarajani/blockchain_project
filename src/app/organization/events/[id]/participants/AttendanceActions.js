
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AttendanceActions({
  eventId,
  attendanceId,
  currentStatus,
  hasCertificate,
  eventStatus,
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const canManageAttendance = ["PUBLISHED", "COMPLETED"].includes(
    eventStatus
  );

  async function updateAttendance(status) {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/events/${eventId}/participants/${attendanceId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update attendance."
        );
      }

      setMessage(`Attendance successfully marked as ${status}.`);
      setMessageType("success");

      router.refresh();
    } catch (error) {
      setMessage(error.message);
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  if (hasCertificate) {
    return (
      <span className="text-xs font-medium text-slate-400">
        Locked — Certificate Issued
      </span>
    );
  }

  if (!canManageAttendance) {
    return (
      <span className="text-xs text-slate-400">
        Available after publishing
      </span>
    );
  }

  return (
    <div className="min-w-36 space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => updateAttendance("PRESENT")}
          disabled={loading || currentStatus === "PRESENT"}
          className="rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading && currentStatus !== "PRESENT"
            ? "Saving..."
            : "Present"}
        </button>

        <button
          type="button"
          onClick={() => updateAttendance("ABSENT")}
          disabled={loading || currentStatus === "ABSENT"}
          className="rounded-md bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading && currentStatus !== "ABSENT"
            ? "Saving..."
            : "Absent"}
        </button>
      </div>

      {message && (
        <p
          role="status"
          className={`text-xs ${
            messageType === "error"
              ? "text-red-600"
              : "text-emerald-700"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
