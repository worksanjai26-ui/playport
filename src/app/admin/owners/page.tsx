import { renderAdminSection } from "@/components/admin/render-admin-section";

export const metadata = { title: "Owner verification" };

export default function AdminOwnersPage() {
  return renderAdminSection("owners");
}
