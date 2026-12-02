import { Footer } from "@/components/landing/Footer";
import { Header } from "@/components/landing/Header";
import { Hero } from "@/components/landing/Hero";
import { PainPoints } from "@/components/landing/PainPoints";
import { TestSignupCta } from "@/components/landing/TestSignupCta";
import { ReportShowcase } from "@/components/landing/ReportShowcase";
import { ResearchEvidence } from "@/components/landing/ResearchEvidence";
import { SourceVerification } from "@/components/landing/SourceVerification";
import { SpacedRecall } from "@/components/landing/SpacedRecall";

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
