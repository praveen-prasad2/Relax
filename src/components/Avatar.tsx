"use client";

import Image from "next/image";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: () => fetch("/api/users/profile").then((r) => r.json()),
  });
}

export function useDisplayName() {
  const { data: session } = useSession();
  const { data: profile } = useProfile();
  return profile?.displayName || (session?.user as { name?: string })?.name || "User";
}

export function Avatar({ name, src, size = 36 }: { name: string; src?: string; size?: number }) {
  if (src) {
    return <Image src={src} alt="" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-rose-400 font-bold text-white ring-2 ring-white"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials || "U"}
    </span>
  );
}
