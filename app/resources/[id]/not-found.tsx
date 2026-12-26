import Link from "next/link";

// Custom 404 for an unknown study room id.
export default function RoomNotFound() {
  return (
    <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <p className="text-5xl font-bold text-indigo-600">404</p>
      <h1 className="mt-3 text-xl font-semibold">Study room not found</h1>
      <p className="mt-2 text-slate-600">
        We could not find a study room with that id. It may have been removed, or the link is wrong.
      </p>
      <Link
        href="/resources"
        className="mt-6 inline-block rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
      >
        Back to all study rooms
      </Link>
    </section>
  );
}
