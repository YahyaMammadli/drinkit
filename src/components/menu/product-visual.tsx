/* eslint-disable @next/next/no-img-element -- фото из public/uploads, размеры заранее неизвестны */
const tints = ["bg-ice", "bg-pink", "bg-[#FFE9D6]", "bg-[#EAF8C4]"];

/** Фото позиции или стаканчик-заглушка на цветной подложке (как в макете). */
export function ProductVisual({ name, imageUrl, index = 0, className = "" }: { name: string; imageUrl: string | null; index?: number; className?: string }) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${tints[index % tints.length]} ${className}`}>
      {imageUrl ? (
        <img src={imageUrl} alt={name} className="size-full object-cover" />
      ) : (
        <div className="h-[60%] w-[30%] max-w-24 rounded-[20px] bg-white" aria-hidden />
      )}
    </div>
  );
}

export function Badge({ badge }: { badge: "NEW" | "HIT" | null }) {
  if (!badge) return null;
  return badge === "NEW" ? (
    <span className="rounded-full bg-lime px-3 py-1 text-xs font-extrabold text-ink">НОВИНКА</span>
  ) : (
    <span className="rounded-full bg-orange px-3 py-1 text-xs font-extrabold text-white">ХИТ</span>
  );
}
