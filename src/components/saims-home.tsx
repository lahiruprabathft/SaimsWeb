import {
  ArrowRight,
  Network,
  ClipboardList,
  Eye,
  Check,
  Utensils,
  Coffee,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PublicLayout,
  SiteLink,
  Eyebrow,
  PosPreview,
  FeaturesGrid,
  Industries,
  ModulesGrid,
  CloudSection,
  FinalCTA,
} from "@/components/saims-site";
import { ImplementationJourney, IntroductionVideo } from "@/components/marketing-sections";
import { MarketingPhoto, usePublicContent } from "@/components/public-content";
import { ArticleCards } from "@/components/articles";
import { photography } from "@/lib/public-photography";
export function HomePage() {
  const data = usePublicContent();
  const document = data?.document;
  return (
    <PublicLayout>
      <section className="hero">
        <MarketingPhoto
          className="hero-photo"
          image={document?.cover?.image ?? document?.image ?? photography.hero.image}
          alt={document?.cover?.alt ?? document?.alt ?? photography.hero.alt}
          width={document?.cover?.width} height={document?.cover?.height} responsive={document?.cover?.responsive}
          priority
          sizes="100vw"
        />
        <div className="hero-shade" />
        <div className="container hero-inner">
          <Eyebrow>BUILT FOR HOSPITALITY. DESIGNED TO CONNECT.</Eyebrow>
          <h1>{document?.heading}</h1>
          <p className="hero-copy">{document?.intro}</p>
          <div className="hero-actions">
            <Button asChild size="lg">
              <SiteLink to="/request-demo">
                Request a Demo
                <ArrowRight />
              </SiteLink>
            </Button>
            <Button asChild variant="outline" className="hero-outline" size="lg">
              <SiteLink to="/modules">
                Explore the Platform
                <ArrowRight />
              </SiteLink>
            </Button>
          </div>
          <div className="hero-note">
            <span className="status-dot" />
            POS available today. A connected platform for tomorrow.
          </div>
        </div>
        <div className="hero-bottom">
          <div className="container">
            <span>DESIGNED FOR THE WAY YOU WORK</span>
            <strong>
              <Utensils />
              Restaurants
            </strong>
            <strong>
              <Coffee />
              Cafés
            </strong>
            <strong>
              <Building2 />
              Hotels & resorts
            </strong>
          </div>
        </div>
      </section>
      <section className="challenge-band">
        <div className="container challenge-grid">
          <div className="challenge-intro">
            Great hospitality.
            <br />
            Without the operational chaos.
          </div>
          {[
            {
              icon: Network,
              title: "Disconnected workflows",
              text: "Bring orders, billing and service together.",
            },
            {
              icon: ClipboardList,
              title: "Too much manual work",
              text: "Keep daily operations moving efficiently.",
            },
            {
              icon: Eye,
              title: "Limited business visibility",
              text: "See what’s happening across your sales.",
            },
          ].map((item) => (
            <div className="challenge-item" key={item.title}>
              <item.icon />
              <div>
                <strong>{item.title}</strong>
                {item.text}
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="section">
        <div className="container platform-layout">
          <div>
            <Eyebrow>MEET SAIMS</Eyebrow>
            <h2>
              One clear view.
              <br />A better way to operate.
            </h2>
            <p className="section-description">
              Sales and Inventory Management System — a modular, cloud-hosted platform built around
              the everyday needs of hospitality businesses.
            </p>
            <div className="benefit-list">
              {[
                "Keep tables, orders and billing connected",
                "Give your team a consistent daily workflow",
                "Turn sales activity into useful business visibility",
              ].map((x) => (
                <p key={x}>
                  <Check />
                  {x}
                </p>
              ))}
            </div>
            <SiteLink to="/products/pos" className="text-link">
              Discover SAIMS POS
              <ArrowRight />
            </SiteLink>
          </div>
          <PosPreview />
        </div>
      </section>
      <IntroductionVideo />
      <section className="section section-tint">
        <div className="container">
          <div className="section-heading">
            <div>
              <Eyebrow>THE DETAILS THAT MAKE THE DIFFERENCE</Eyebrow>
              <h2>POS tools for the whole service.</h2>
              <p className="section-description">
                Move from reservations and guest handling to kitchen tickets, settlement and
                end-of-shift reports.
              </p>
            </div>
            <SiteLink to="/products/pos" className="text-link">
              Explore all POS features
              <ArrowRight />
            </SiteLink>
          </div>
          <FeaturesGrid />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <Eyebrow>YOUR BUSINESS. YOUR WAY.</Eyebrow>
              <h2>At home in hospitality.</h2>
              <p className="section-description">
                Different spaces. Different service styles. One practical foundation for your daily
                operations.
              </p>
            </div>
          </div>
          <Industries />
        </div>
      </section>
      <section className="section section-tint">
        <div className="container">
          <div className="section-heading">
            <div>
              <Eyebrow>A PLATFORM THAT LOOKS AHEAD</Eyebrow>
              <h2>
                Start with POS.
                <br />
                See what comes next.
              </h2>
              <p className="section-description">
                Our available POS is the first step. PMS, Inventory, Payroll and Finance are
                planned.
              </p>
            </div>
            <SiteLink to="/modules" className="text-link">
              Explore the platform
              <ArrowRight />
            </SiteLink>
          </div>
          <ModulesGrid />
        </div>
      </section>
      <CloudSection />
      <ImplementationJourney />
      <section className="section section-tint">
        <div className="container platform-layout">
          <div>
            <Eyebrow>VISIBILITY THAT MATTERS</Eyebrow>
            <h2>
              Move beyond the daily rush.
              <br />
              See the bigger picture.
            </h2>
            <p className="section-description">
              Sales and operational reports help managers understand business activity and bring
              more clarity to everyday decisions.
            </p>
            <div className="benefit-list">
              <p>
                <Check />
                Review sales activity
              </p>
              <p>
                <Check />
                Stay closer to daily operations
              </p>
              <p>
                <Check />
                Support informed management decisions
              </p>
            </div>
            <SiteLink to="/features/sales-reporting" className="text-link">
              Explore sales reporting
              <ArrowRight />
            </SiteLink>
          </div>
          <div className="report-visual">
            <div className="report-label">
              SALES VISIBILITY <span>Illustrative · Not actual data</span>
            </div>
            <div className="report-title">A clearer view of your day.</div>
            <div
              className="report-chart"
              aria-label="Illustrative sales chart with no real business data"
            >
              {[45, 68, 52, 80, 62, 92, 72].map((h, i) => (
                <div key={i} className={`report-bar bar-${h}`}>
                  <span>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}</span>
                </div>
              ))}
            </div>
            <div className="report-bottom">
              <span>Sales activity</span>
              <span>Operational reporting</span>
              <span>Management visibility</span>
            </div>
          </div>
        </div>
      </section>
      {Boolean(data?.entries?.length) && (
        <section className="section">
          <div className="container">
            <div className="section-heading">
              <div>
                <Eyebrow>HOSPITALITY GUIDES</Eyebrow>
                <h2>Plan your next step with POS.</h2>
              </div>
              <SiteLink to="/blog" className="text-link">
                Browse guides
                <ArrowRight aria-hidden />
              </SiteLink>
            </div>
            <ArticleCards entries={data?.entries ?? []} />
          </div>
        </section>
      )}
      <FinalCTA />
    </PublicLayout>
  );
}
