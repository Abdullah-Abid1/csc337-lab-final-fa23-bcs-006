import Link from "next/link";
import NavAuth from "@/components/NavAuth";

// Server Component. Only <NavAuth> is a Client Component (it needs the session).
export default function Navbar() {
  const links = [
    { href: "/", label: "Home" },
    { href: "/resources", label: "Study rooms" },
    { href: "/dashboard", label: "Dashboard", protected: true },
  ];
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-indigo-700">
          CampusRooms
        </Link>
        <ul className="flex flex-wrap gap-4 text-sm font-medium text-slate-700">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} prefetch={l.protected ? false : undefined} className="hover:text-indigo-700">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ml-auto">
          <NavAuth />
        </div>
      </nav>
    </header>
  );
}
