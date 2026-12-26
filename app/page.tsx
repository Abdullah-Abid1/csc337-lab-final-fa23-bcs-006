import Link from "next/link";

// SSG: no request data, fully static at build time.
export const dynamic = "force-static";

export default function HomePage() {
  return (
    <section className="space-y-8">
      <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 p-8 text-white shadow">
        <p className="text-sm font-semibold uppercase tracking-wider text-indigo-100">
          Campus Resource Booking Service
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Book a quiet study room in seconds</h1>
        <p className="mt-3 max-w-2xl text-indigo-50">
          Browse study rooms across campus, check capacity and amenities, and reserve a time slot.
          The system stops double bookings: if your time slot overlaps an existing booking, you are
          told straight away.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/resources" className="rounded-lg bg-white px-4 py-2 font-semibold text-indigo-700 hover:bg-indigo-50">
            Browse study rooms
          </Link>
          <Link href="/dashboard" prefetch={false} className="rounded-lg border border-white/70 px-4 py-2 font-semibold text-white hover:bg-white/10">
            My bookings
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Find a room", "Search by name, building or amenity, with pagination.", "/resources"],
          ["Book a slot", "Students pick a room, date and time from their dashboard.", "/dashboard"],
          ["Manage bookings", "Staff review all bookings and move them forward.", "/staff"],
        ].map(([title, text, href]) => (
          <Link key={href} href={href} prefetch={href === "/resources" ? undefined : false} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-300">
            <h2 className="font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{text}</p>
          </Link>
        ))}
      </div>

      <p className="text-sm text-slate-500">
        Test accounts: <code>student1 / pass1234</code> and <code>staff1 / pass1234</code>.
      </p>
    </section>
  );
}
