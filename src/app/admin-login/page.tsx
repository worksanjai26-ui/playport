import { notFound } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { BrandLogo } from "@/components/common/brand-logo";
import { adminSiteReady, isAdminSite } from "@/lib/admin-site";

export const metadata = { title: "Admin sign in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  if (!isAdminSite()) notFound();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="flex">
          <BrandLogo href="/login" subtitle="Admin Console" />
        </div>
        <div className="mt-6 rounded-2xl bg-white p-4 sm:p-6 text-black">
          <h1 className="text-2xl font-bold">Sign in</h1>
          {adminSiteReady() ? (
            <AdminLoginForm />
          ) : (
            <p className="mt-2 text-sm text-zinc-600">The admin account isn&apos;t set up yet. Run the setup step, then refresh this page.</p>
          )}
        </div>
      </div>
    </main>
  );
}
