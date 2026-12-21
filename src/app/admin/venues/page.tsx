import { renderAdminSection } from "@/components/admin/render-admin-section";

export const metadata = { title: "Venue approvals" };

export default function AdminVenuesPage() {
  return renderAdminSection("venues");
}
