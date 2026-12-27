
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CreateEventForm() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    venue: "",
    startsAt: "",
    endsAt: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setMessageType("");

    try {
      const response = await fetch("/api/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to create the event.");
      }

      setMessage("Event created successfully.");
      setMessageType("success");

      setFormData({
        title: "",
        description: "",
        venue: "",
        startsAt: "",
        endsAt: "",
      });

      router.refresh();
    } catch (error) {
      setMessage(error.message || "Something went wrong.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div>
        <h3 className="text-lg font-bold text-[#142d4e]">
          Create New Event
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Enter the details of the event you want to organize.
        </p>
      </div>

      {message && (
        <div
          className={`rounded-lg border p-3 text-sm ${
            messageType === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message}
        </div>
      )}

      <div>
        <label
          htmlFor="title"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Event Title *
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          minLength={3}
          maxLength={200}
          value={formData.title}
          onChange={handleChange}
          placeholder="Enter event title"
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        />
      </div>

      <div>
        <label
          htmlFor="description"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Event Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          maxLength={2000}
          value={formData.description}
          onChange={handleChange}
          placeholder="Describe the purpose or details of the event"
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        />
      </div>

      <div>
        <label
          htmlFor="venue"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Venue *
        </label>
        <input
          id="venue"
          name="venue"
          type="text"
          required
          minLength={3}
          maxLength={255}
          value={formData.venue}
          onChange={handleChange}
          placeholder="Enter event venue"
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="startsAt"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Start Date and Time *
          </label>
          <input
            id="startsAt"
            name="startsAt"
            type="datetime-local"
            required
            value={formData.startsAt}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div>
          <label
            htmlFor="endsAt"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            End Date and Time
          </label>
          <input
            id="endsAt"
            name="endsAt"
            type="datetime-local"
            min={formData.startsAt || undefined}
            value={formData.endsAt}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        <button
          type="reset"
          onClick={() =>
            setFormData({
              title: "",
              description: "",
              venue: "",
              startsAt: "",
              endsAt: "",
            })
          }
          disabled={loading}
          className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          Clear Form
        </button>

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Saving Event..." : "Save as Draft"}
        </button>
      </div>
    </form>
  );
}
