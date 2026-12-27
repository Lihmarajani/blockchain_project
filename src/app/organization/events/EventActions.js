
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

function toLocalDateTime(value) {
  if (!value) return "";

  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

export default function EventActions({ event }) {
  const router = useRouter();

  const [showDetails, setShowDetails] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [formData, setFormData] = useState({
    title: event.title || "",
    description: event.description || "",
    venue: event.venue || "",
    startsAt: toLocalDateTime(event.startsAt),
    endsAt: toLocalDateTime(event.endsAt),
  });

  async function sendRequest(data) {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`/api/events/${event.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const text = await response.text();
      let result;

      try {
        result = text ? JSON.parse(text) : {};
      } catch {
        throw new Error("The server returned an invalid response.");
      }

      if (!response.ok) {
        throw new Error(result.message || "Unable to update event.");
      }

      setMessage(result.message || "Event updated successfully.");
      setShowEdit(false);

      router.refresh();
    } catch (error) {
      setMessage(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function handleEdit(eventObject) {
    eventObject.preventDefault();

    sendRequest(formData);
  }

  function handleStatusChange(status) {
    const confirmation = window.confirm(
      `Are you sure you want to change this event to ${status}?`
    );

    if (!confirmation) return;

    sendRequest({ status });
  }

  function handleOpenEdit() {
    setFormData({
      title: event.title || "",
      description: event.description || "",
      venue: event.venue || "",
      startsAt: toLocalDateTime(event.startsAt),
      endsAt: toLocalDateTime(event.endsAt),
    });

    setShowEdit(true);
    setShowDetails(false);
  }

  return (
    <div className="min-w-[150px] space-y-2">
      {message && (
        <p className="max-w-[220px] text-xs text-slate-600">
          {message}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setShowDetails(true)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          View
        </button>

        {event.status === "DRAFT" && (
          <>
            <button
              type="button"
              onClick={handleOpenEdit}
              disabled={loading}
              className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
            >
              Edit
            </button>

            <button
              type="button"
              onClick={() => handleStatusChange("PUBLISHED")}
              disabled={loading}
              className="rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              Publish
            </button>

            <button
              type="button"
              onClick={() => handleStatusChange("CANCELLED")}
              disabled={loading}
              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Cancel
            </button>
          </>
        )}

        {event.status === "PUBLISHED" && (
          <>
            <button
              type="button"
              onClick={() => handleStatusChange("COMPLETED")}
              disabled={loading}
              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Complete
            </button>

            <button
              type="button"
              onClick={() => handleStatusChange("CANCELLED")}
              disabled={loading}
              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Cancel
            </button>
          </>
        )}
      </div>

      {showDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-xl font-bold text-[#142d4e]">
              Event Details
            </h3>

            <div className="mt-5 space-y-4 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Event Title
                </p>
                <p className="mt-1 font-semibold text-slate-800">
                  {event.title}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Description
                </p>
                <p className="mt-1 text-slate-700">
                  {event.description || "No description provided."}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Venue
                </p>
                <p className="mt-1 text-slate-700">{event.venue}</p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Schedule
                </p>
                <p className="mt-1 text-slate-700">
                  Start: {new Date(event.startsAt).toLocaleString("en-PH")}
                </p>
                <p className="mt-1 text-slate-700">
                  End: {event.endsAt
                    ? new Date(event.endsAt).toLocaleString("en-PH")
                    : "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Status
                </p>
                <p className="mt-1 font-semibold text-[#142d4e]">
                  {event.status}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Participants
                </p>
                <p className="mt-1 text-slate-700">
                  {event._count?.attendances ?? 0}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className="rounded-lg bg-[#142d4e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleEdit}
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-xl font-bold text-[#142d4e]">
              Edit Draft Event
            </h3>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Event Title
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={200}
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Description
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Venue
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={255}
                value={formData.venue}
                onChange={(e) =>
                  setFormData({ ...formData, venue: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Start Date and Time
              </label>
              <input
                type="datetime-local"
                required
                value={formData.startsAt}
                onChange={(e) =>
                  setFormData({ ...formData, startsAt: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                End Date and Time
              </label>
              <input
                type="datetime-local"
                min={formData.startsAt || undefined}
                value={formData.endsAt}
                onChange={(e) =>
                  setFormData({ ...formData, endsAt: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setShowEdit(false)}
                disabled={loading}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600"
              >
                Close
              </button>

              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-[#142d4e] px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
