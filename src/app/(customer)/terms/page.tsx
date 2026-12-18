import Link from "next/link";

export const metadata = { title: "Terms of Service · PlayPort" };

// Placeholder until the PlayPort team publishes the final document.
export default function Page() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold text-black">Terms of Service</h1>
      <p className="prose-width mt-3 text-sm leading-relaxed text-zinc-700">
        Our Terms of Service is being finalised and will be published here before launch. If you have a
        question in the meantime, message us from Arena Support in the app.
      </p>
      <Link href="/register" className="mt-6 inline-block text-sm font-semibold text-black underline underline-offset-2">
        Back to sign up
      </Link>
    </div>
  );
}
