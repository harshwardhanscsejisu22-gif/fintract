import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="relative grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-[10px] font-black text-black shadow-[0_0_30px_rgba(99,102,241,0.45)]">
        FX
      </span>
      <span className="text-sm md:text-base">
        Foresight<span className="text-primary">X</span>
      </span>
    </Link>
  );
}
