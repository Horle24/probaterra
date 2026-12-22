import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCaseById } from "@/lib/db/store";
import { WizardProvider } from "@/store/wizardStore";
import { WizardShell } from "@/components/wizard/WizardShell";
import { AppHeader } from "@/components/AppHeader";

export default async function WizardPage({
  searchParams,
}: {
  searchParams: Promise<{ resume?: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/wizard");
  }

  const { resume } = await searchParams;
  const initialCase = resume ? (await getCaseById(resume, session.user.id)) ?? undefined : undefined;

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader subtitle="New Case Intake" />

      <WizardProvider initialCase={initialCase}>
        <WizardShell />
      </WizardProvider>
    </div>
  );
}
