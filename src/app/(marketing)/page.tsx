import { Footer } from "@/features/landing/components/Footer";
import { Header } from "@/features/landing/components/Header";
import { Hero } from "@/features/landing/components/Hero";
import { PainPoints } from "@/features/landing/components/PainPoints";
import { TestSignupCta } from "@/features/landing/components/TestSignupCta";
import { ReportShowcase } from "@/features/landing/components/ReportShowcase";
import { ResearchEvidence } from "@/features/landing/components/ResearchEvidence";
import { SourceVerification } from "@/features/landing/components/SourceVerification";
import { SpacedRecall } from "@/features/landing/components/SpacedRecall";

export default function Home() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Hero />
        <ReportShowcase />
        <SourceVerification />
        <SpacedRecall />
        <ResearchEvidence />
        <PainPoints />
        <TestSignupCta />
      </main>
      <Footer />
    </>
  );
}
