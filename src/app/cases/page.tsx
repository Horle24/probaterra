import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { listCasesForUser } from "@/lib/db/store";
import { AppHeader } from "@/components/AppHeader";
import { CasesList } from "@/components/cases/CasesList";

export default async function CasesPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/cases");
  }

  const cases = await listCasesForUser(session.user.id);

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader subtitle="My Cases" />
      <CasesList initialCases={cases} />
    </div>
  );
}
