import { renderAdminSection } from "@/components/admin/render-admin-section";

export const metadata = { title: "All bookings" };

export default function AdminBookingsPage() {
  return renderAdminSection("bookings");
}
