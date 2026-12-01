import { HiOutlineSquares2X2, HiOutlineCalendarDays, HiOutlineUserCircle } from "react-icons/hi2";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", Icon: HiOutlineSquares2X2 },
  { href: "/attendance", label: "Attendance", Icon: HiOutlineCalendarDays },
  { href: "/profile", label: "Profile", Icon: HiOutlineUserCircle },
];

export function isActive(pathname: string, href: string) {
  return pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
}
