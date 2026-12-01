import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BottomNavbar } from "@/components/BottomNavbar";
import { Header, Sidebar } from "@/components/Header";
import { MidnightRefresher } from "@/components/MidnightRefresher";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  return (
    <div className="min-h-dvh bg-surface md:pl-64">
      <MidnightRefresher />
      <Sidebar />
      <Header />
      <main className="mx-auto w-full max-w-5xl px-4 pb-32 pt-5 md:px-8 md:pb-12 md:pt-10">{children}</main>
      <BottomNavbar />
    </div>
  );
}
