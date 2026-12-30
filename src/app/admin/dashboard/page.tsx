import { renderAdminSection } from "@/components/admin/render-admin-section";

export const metadata = { title: "Admin overview" };

export default function AdminDashboardPage() {
  return renderAdminSection("overview");
}
