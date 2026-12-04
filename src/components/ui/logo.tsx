import Link from "next/link";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-3 text-xl font-extrabold ${light ? "text-white" : "text-ink"}`}>
      <span className={`block size-9 rounded-full ${light ? "bg-white" : "bg-primary"}`} />
      drinkit
    </Link>
  );
}
