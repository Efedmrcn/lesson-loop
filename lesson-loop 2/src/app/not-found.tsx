import Link from "next/link";

export default function NotFound() {
  return (
    <div className="px-4 py-24 text-center">
      <h1 className="text-3xl font-extrabold">We couldn&apos;t find that page</h1>
      <Link href="/" className="mt-6 inline-block rounded-full bg-brand px-5 py-2 text-sm font-bold text-white hover:bg-brand-dark">Back to the tools</Link>
    </div>
  );
}
