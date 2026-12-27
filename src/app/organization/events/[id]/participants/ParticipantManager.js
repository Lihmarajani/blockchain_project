
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ParticipantManager({
  eventId,
  eventStatus,
}) {
  const router = useRouter();

  const [mode, setMode] = useState("existing");
  const [search, setSearch] = useState("");
  const [holders, setHolders] = useState([]);
  const [selectedHolder, setSelectedHolder] = useState(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

  const [activationUrl, setActivationUrl] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [copying, setCopying] = useState(false);

  const canAddParticipants = ["DRAFT", "PUBLISHED"].includes(
    eventStatus
  );

  function showMessage(text, type = "success") {
    setMessage(text);
    setMessageType(type);
  }

  async function searchHolders() {
    if (search.trim().length < 2) {
      setHolders([]);
      showMessage(
        "Enter at least two characters to search.",
        "error"
      );
      return;
    }

    setSearching(true);
    setMessage("");
    setSelectedHolder(null);

    try {
      const response = await fetch(
        `/api/events/${eventId}/participants?q=${encodeURIComponent(
          search.trim()
        )}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to search Certificate Holders."
        );
      }

      setHolders(data.holders || []);

      if (!data.holders?.length) {
        showMessage(
          "No available Certificate Holders found.",
          "error"
        );
      }
    } catch (error) {
      showMessage(error.message, "error");
      setHolders([]);
    } finally {
      setSearching(false);
    }
  }

  async function addExistingHolder() {
    if (!selectedHolder) {
      showMessage(
        "Please select a Certificate Holder first.",
        "error"
      );
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/events/${eventId}/participants`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            holderId: selectedHolder.id,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to add participant."
        );
      }

      showMessage(
        `${selectedHolder.fullName} was successfully added to the event.`
      );

      setSelectedHolder(null);
      setSearch("");
      setHolders([]);

      router.refresh();
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setLoading(false);
    }
  }

  async function registerNewHolder(event) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setActivationUrl("");

    try {
      const response = await fetch(
        `/api/events/${eventId}/participants`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim().toLowerCase(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to register Certificate Holder."
        );
      }

      setActivationUrl(data.activationUrl || "");
      showMessage(data.message || "Holder registered successfully.");

      setFullName("");
      setEmail("");

      router.refresh();
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setLoading(false);
    }
  }

  async function copyActivationLink() {
    if (!activationUrl) return;

    setCopying(true);

    try {
      await navigator.clipboard.writeText(activationUrl);
      showMessage("Activation link copied successfully.");
    } catch {
      showMessage(
        "Unable to copy automatically. Select and copy the activation link manually.",
        "error"
      );
    } finally {
      setCopying(false);
    }
  }

  if (!canAddParticipants) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <p className="text-sm font-semibold text-amber-800">
          Participant registration is unavailable.
        </p>
        <p className="mt-1 text-sm text-amber-700">
          Participants cannot be added to completed or cancelled events.
        </p>
      </div>
    );
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <h3 className="text-lg font-bold text-[#142d4e]">
          Add Event Participants
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Select an existing Certificate Holder or register a new account.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        <button
          type="button"
          onClick={() => {
            setMode("existing");
            setMessage("");
            setActivationUrl("");
          }}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            mode === "existing"
              ? "bg-[#142d4e] text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          Existing Holder
        </button>

        <button
          type="button"
          onClick={() => {
            setMode("new");
            setMessage("");
            setActivationUrl("");
          }}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            mode === "new"
              ? "bg-[#142d4e] text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          Register New Holder
        </button>
      </div>

      {message && (
        <div
          className={`mb-5 rounded-lg border p-4 text-sm ${
            messageType === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
          role="status"
        >
          {message}
        </div>
      )}

      {mode === "existing" && (
        <div className="space-y-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              searchHolders();
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by full name or email address"
              minLength={2}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />

            <button
              type="submit"
              disabled={searching}
              className="rounded-lg bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4069] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {searching ? "Searching..." : "Search Holders"}
            </button>
          </form>

          {holders.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Available Certificate Holders
                </p>
              </div>

              <div className="divide-y divide-slate-100">
                {holders.map((holder) => (
                  <button
                    type="button"
                    key={holder.id}
                    onClick={() => setSelectedHolder(holder)}
                    className={`flex w-full flex-col gap-1 px-4 py-4 text-left transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between ${
                      selectedHolder?.id === holder.id
                        ? "bg-teal-50 ring-1 ring-inset ring-teal-500"
                        : ""
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#142d4e]">
                        {holder.fullName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {holder.email}
                      </p>
                    </div>

                    <span className="text-xs font-semibold text-teal-700">
                      {selectedHolder?.id === holder.id
                        ? "Selected"
                        : "Select Holder"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedHolder && (
            <div className="flex flex-col justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase text-teal-700">
                  Selected Holder
                </p>
                <p className="mt-1 font-semibold text-[#142d4e]">
                  {selectedHolder.fullName}
                </p>
                <p className="text-xs text-slate-600">
                  {selectedHolder.email}
                </p>
              </div>

              <button
                type="button"
                onClick={addExistingHolder}
                disabled={loading}
                className="rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Adding..." : "Add to Event"}
              </button>
            </div>
          )}
        </div>
      )}

      {mode === "new" && (
        <form onSubmit={registerNewHolder} className="space-y-4">
          <div>
            <label
              htmlFor="holderFullName"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Full Name
            </label>

            <input
              id="holderFullName"
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Enter the holder's full name"
              minLength={2}
              maxLength={150}
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div>
            <label
              htmlFor="holderEmail"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Email Address
            </label>

            <input
              id="holderEmail"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter the holder's email address"
              maxLength={254}
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
            <p className="text-sm font-semibold text-blue-800">
              Account Activation
            </p>
            <p className="mt-1 text-xs leading-5 text-blue-700">
              A new Certificate Holder account will be created as inactive.
              The holder must use the generated activation link to set a
              permanent password. The activation link expires after 24 hours.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Registering..." : "Register and Add to Event"}
          </button>

          {activationUrl && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
              <h4 className="font-semibold text-emerald-800">
                Account Created Successfully
              </h4>

              <p className="mt-2 text-sm text-emerald-700">
                Copy this activation link and share it privately with the
                Certificate Holder.
              </p>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  readOnly
                  value={activationUrl}
                  aria-label="Account activation link"
                  className="min-w-0 flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-3 text-xs text-slate-700"
                  onFocus={(event) => event.target.select()}
                />

                <button
                  type="button"
                  onClick={copyActivationLink}
                  disabled={copying}
                  className="rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  {copying ? "Copying..." : "Copy Link"}
                </button>
              </div>

              <p className="mt-3 text-xs text-emerald-700">
                Treat this link as a temporary credential. Anyone who has it
                may activate the account before it expires.
              </p>
            </div>
          )}
        </form>
      )}
    </section>
  );
}
