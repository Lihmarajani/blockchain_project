
export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-3xl">
          !
        </div>

        <h1 className="mt-6 text-2xl font-bold text-[#142d4e]">
          Access Denied
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          You are authenticated, but your account does not have permission
          to access this page. Please contact the platform administrator
          if you believe this is an error.
        </p>

        <a
          href="/"
          className="mt-6 inline-flex rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
        >
          Return to Dashboard
        </a>
      </div>
    </main>
  );
}
