import { renderAdminSection } from "@/components/admin/render-admin-section";
import { ReportedContent } from "@/components/admin/reported-content";
import { getAdminSession } from "@/services/auth.service";
import { getOpenReports } from "@/services/safety.service";

export const metadata = { title: "Reports" };

export default function AdminReportsPage() {
  return renderAdminSection("reports", reportedContent());
}

async function reportedContent() {
  const items = (await getAdminSession()) ? await getOpenReports() : [];
  return <ReportedContent items={items} />;
}
