import { renderAdminSection } from "@/components/admin/render-admin-section";

export const metadata = { title: "Users" };

export default function AdminUsersPage() {
  return renderAdminSection("users");
}
