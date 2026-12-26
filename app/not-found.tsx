import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-lg text-center">
      <p className="text-5xl font-bold text-indigo-600">404</p>
      <h1 className="mt-3 text-xl font-semibold">Page not found</h1>
      <Link href="/" className="mt-6 inline-block text-indigo-700 hover:underline">
        Go to the home page
      </Link>
    </section>
  );
}
