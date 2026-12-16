import Link from "next/link";
import { Scale, FileStack, PlaneTakeoff, ShieldAlert, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

export default async function Home() {
  const session = await auth();

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-2">
            <Scale size={22} className="text-slate-900" />
            <span className="font-serif text-lg font-semibold text-slate-900">
              Probaterra
            </span>
          </div>
          <div className="flex items-center gap-3">
            {session?.user ? (
              <Link href="/wizard">
                <Button>Go to Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost">Log in</Button>
                </Link>
                <Link href="/register">
                  <Button>Start a Case</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-6 pt-20 pb-16 text-center">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          For estate & immigration counsel
        </p>
        <h1 className="font-serif text-4xl font-semibold leading-tight text-slate-900 sm:text-5xl">
          Cross-border probate paperwork,
          <br /> assembled in minutes, not weeks.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600">
          Upload flight tickets. We reconstruct travel history, flag immigration overstays
          automatically, and assemble a filing-ready document packet — affidavit, travel
          timeline, and mitigation letter — in one pass.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/wizard">
            <Button size="lg">
              Start a Case <ArrowRight size={16} />
            </Button>
          </Link>
        </div>
      </section>

      <section className="border-t border-slate-100 bg-slate-50">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="grid gap-6 sm:grid-cols-3">
            <FeatureCard
              icon={<FileStack size={20} />}
              title="Affidavit of Assets & Lineage"
              description="A standardized inheritance declaration, adapted to the target filing jurisdiction."
            />
            <FeatureCard
              icon={<PlaneTakeoff size={20} />}
              title="Travel Timeline Schedule"
              description="Flight tickets reconstructed into a chronological table that proves physical presence."
            />
            <FeatureCard
              icon={<ShieldAlert size={20} />}
              title="Overstay Mitigation Letter"
              description="Automatically drafted when total presence crosses the 90-day threshold."
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16">
        <h2 className="font-serif text-2xl font-semibold text-slate-900">How it works</h2>
        <ol className="mt-6 space-y-4">
          <Step
            number="01"
            title="Enter estate basics"
            description="Deceased's name, date of death, country of domicile, and target jurisdiction."
          />
          <Step
            number="02"
            title="Upload flight tickets"
            description="PDFs or photos of boarding passes and itineraries — OCR extracts the dates automatically."
          />
          <Step
            number="03"
            title="Review the presence calculation"
            description="We total consecutive days in the target country and flag overstays at 90+ days."
          />
          <Step
            number="04"
            title="Generate, preview, and download"
            description="Preview the watermarked packet, then unlock a verification-stamped final copy."
          />
        </ol>
      </section>

      <footer className="border-t border-slate-100">
        <div className="mx-auto max-w-6xl px-6 py-8 text-xs text-slate-400">
          Probaterra is an MVP demo. Document templates are illustrative and not a
          substitute for jurisdiction-specific legal advice.
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
        {icon}
      </div>
      <h3 className="font-medium text-slate-900">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{description}</p>
    </div>
  );
}

function Step({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <li className="flex gap-4">
      <span className="font-serif text-sm font-semibold text-slate-300">{number}</span>
      <div>
        <p className="font-medium text-slate-900">{title}</p>
        <p className="mt-0.5 text-sm text-slate-500">{description}</p>
      </div>
    </li>
  );
}
