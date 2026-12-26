import Link from "next/link";
import ResourceCard from "@/components/ResourceCard";
import { apiUrl } from "@/lib/config";
import type { Paginated, StudyRoom } from "@/lib/types";

export const metadata = { title: "Study rooms" };

// SSR: depends on the search query and page number of each request, and availability
// changes all the time, so it is rendered on every request and never cached.
export const dynamic = "force-dynamic";

const LIMIT = 6;

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { q = "", page = "1" } = await searchParams;
  const params = new URLSearchParams({ q, page, limit: String(LIMIT) });
  const res = await fetch(apiUrl(`/resources?${params}`), { cache: "no-store" });
  if (!res.ok) throw new Error(`Could not load study rooms (HTTP ${res.status})`);
  const { data, meta } = (await res.json()) as Paginated<StudyRoom>;

  const pageHref = (p: number) => `/resources?${new URLSearchParams({ q, page: String(p) })}`;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Study rooms</h1>
        <p className="text-sm text-slate-600">{meta.total} rooms found · rendered on the server for each request</p>
      </div>

      <form action="/resources" method="get" className="flex gap-2" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search by name, building or amenity (e.g. Library, projector)"
          aria-label="Search study rooms"
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
        <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          Search
        </button>
      </form>

      {data.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-500">
          No study rooms match “{q}”.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((room) => (
            <ResourceCard key={room.id} room={room} />
          ))}
        </div>
      )}

      <nav aria-label="Pagination" className="flex items-center justify-between text-sm">
        {meta.page > 1 ? (
          <Link href={pageHref(meta.page - 1)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50">
            ← Previous
          </Link>
        ) : (
          <span />
        )}
        <span className="text-slate-600">
          Page {meta.page} of {meta.totalPages}
        </span>
        {meta.page < meta.totalPages ? (
          <Link href={pageHref(meta.page + 1)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50">
            Next →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </section>
  );
}
