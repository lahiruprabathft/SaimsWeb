import { ArrowRight, CalendarDays, ClipboardCheck, LayoutGrid } from "lucide-react";
import { contentPages, modules, features, type ContentPage } from "@/lib/saims-content";
import { marketingAssets } from "@/lib/marketing-assets";
import { EditorialSections, PlacedImage, usePublicContent } from "@/components/public-content";
import {
  PublicLayout,
  PageIntro,
  FinalCTA,
  FeaturesGrid,
  PosPreview,
  ModulesGrid,
  SiteLink,
  Eyebrow,
} from "@/components/saims-site";
import {
  AboutStory,
  ImplementationJourney,
  IntroductionVideo,
} from "@/components/marketing-sections";

const workflows = [
  {
    title: "Set up the shift",
    body: "Organize your menu, item records, floor layout and staff access before orders start.",
    Icon: LayoutGrid,
    path: "/features/menu-stock-master",
  },
  {
    title: "Coordinate table service",
    body: "Keep reservations, guest context and current orders connected to the dining floor.",
    Icon: CalendarDays,
    path: "/features/table-management",
  },
  {
    title: "Check sales after settlement",
    body: "Review what was billed, which discounts were applied, and which sales or tax totals need follow-up.",
    Icon: ClipboardCheck,
    path: "/features/sales-reporting",
  },
];

export function ContentPageView({ page }: { page: ContentPage }) {
  const legal = page.path === "/privacy-policy" || page.path === "/terms-and-conditions";
  const product = page.path === "/products/pos";
  const solution = page.path.startsWith("/solutions/");
  const data = usePublicContent();
  return (
    <PublicLayout renderSections={false}>
      <PageIntro
        title={page.title}
        eyebrow={page.eyebrow}
        description={page.description}
        cta={!legal}
      />
      {page.path === "/about" && <AboutStory />}
      <EditorialSections sections={data?.document.sections ?? []} />
      {(product || solution) && (
        <>
          <section className="section section-tint">
            <div className="container platform-layout">
              <div>
                <Eyebrow>THE DINE-IN WORKFLOW</Eyebrow>
                <h2>Follow an order from the floor to checkout.</h2>
                <p className="section-description">
                  Review how menu items, table selection, guest details and the current order fit
                  into one service workflow.
                </p>
                <SiteLink className="text-link mt-6" to="/features/billing-settlement">
                  See billing and settlement <ArrowRight aria-hidden />
                </SiteLink>
              </div>
              <PosPreview />
            </div>
          </section>
          <section className="section">
            <div className="container">
              <div className="section-heading">
                <h2>{product ? "Explore what SAIMS POS covers" : "POS workflows for your team"}</h2>
              </div>
              {product ? (
                <FeaturesGrid />
              ) : (
                <div className="workflow-links">
                  {workflows.map(({ title, body, path, Icon }) => (
                    <SiteLink key={path} to={path} className="workflow-link">
                      <Icon aria-hidden size={23} />
                      <h3>{title}</h3>
                      <p>{body}</p>
                      <span className="text-link">
                        Explore the workflow <ArrowRight aria-hidden />
                      </span>
                    </SiteLink>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
      {product && <IntroductionVideo />}
      {page.path === "/implementation" && <ImplementationJourney link={false} />}
      {["/support", "/platform/security", "/platform/architecture", "/platform/cloud"].includes(
        page.path,
      ) && (
        <section className="section section-tint">
          <div className="container platform-layout">
            <PlacedImage id="service" initial={marketingAssets.service} className="story-photo" />
            <div>
              <Eyebrow>PLAN FOR YOUR PROPERTY</Eyebrow>
              <h2>Bring your operating requirements to the demo.</h2>
              <p className="section-description">
                Discuss how your users sign in, which reports you need, and who will own day-to-day
                setup. Use your outlet requirements to check the fit before implementation.
              </p>
              <SiteLink className="text-link mt-6" to="/implementation">
                Learn about onboarding <ArrowRight aria-hidden />
              </SiteLink>
            </div>
          </div>
        </section>
      )}
      {!legal && <FinalCTA />}
    </PublicLayout>
  );
}

export function FeaturePage({ slug }: { slug: string }) {
  const feature = features.find((item) => item.slug === slug) ?? features[0];
  const data = usePublicContent();
  return (
    <PublicLayout renderSections={false}>
      <PageIntro title={feature.name} eyebrow="SAIMS POS FEATURE" description={feature.detail} />
      <EditorialSections sections={data?.document.sections ?? []} />
      <section className="section section-tint">
        <div className="container platform-layout">
          <div>
            <Eyebrow>PART OF SAIMS POS</Eyebrow>
            <h2>{feature.description}</h2>
            <p className="section-description">{feature.detail}</p>
            <SiteLink to="/products/pos" className="text-link mt-6">
              See the complete POS <ArrowRight aria-hidden />
            </SiteLink>
          </div>
          <PosPreview />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <h2>Explore related POS workflows.</h2>
          </div>
          <FeaturesGrid limit={3} exclude={slug} />
        </div>
      </section>
      <FinalCTA />
    </PublicLayout>
  );
}

export function ModulePage({ slug }: { slug: string }) {
  const module = modules.find((item) => item.slug === slug) ?? modules[0];
  const available = module.status === "Available";
  const data = usePublicContent();
  return (
    <PublicLayout renderSections={false}>
      <PageIntro
        title={`SAIMS ${module.name}`}
        eyebrow={available ? "AVAILABLE TODAY" : "PLATFORM ROADMAP"}
        description={module.description}
        cta={available}
      />
      <EditorialSections sections={data?.document.sections ?? []} />
      {available ? (
        <>
          <section className="section section-tint">
            <div className="container platform-layout">
              <div>
                <Eyebrow>AVAILABLE POS</Eyebrow>
                <h2>A practical foundation for hospitality.</h2>
                <p className="section-description">
                  Take a table through reservations, order entry and settlement. Use sales,
                  discounts and tax reporting to review the shift.
                </p>
                <SiteLink to="/products/pos" className="text-link mt-6">
                  Explore POS capabilities <ArrowRight aria-hidden />
                </SiteLink>
              </div>
              <PosPreview />
            </div>
          </section>
          <section className="section">
            <div className="container">
              <div className="section-heading">
                <h2>What’s available in SAIMS POS</h2>
              </div>
              <FeaturesGrid />
            </div>
          </section>
        </>
      ) : (
        <section className="section">
          <div className="container">
            <div className="roadmap-visual">
              <span className="status">Planned</span>
              <h2>{module.name} is on the roadmap.</h2>
              <p>
                Feature scope and release timing are pending. For an operational system available
                today, explore SAIMS POS.
              </p>
              <SiteLink to="/modules" className="text-link mt-6">
                View the module roadmap <ArrowRight aria-hidden />
              </SiteLink>
            </div>
          </div>
        </section>
      )}
      <FinalCTA />
    </PublicLayout>
  );
}

export function ModulesPage() {
  return (
    <PublicLayout>
      <PageIntro
        title="Available POS and planned SAIMS modules"
        eyebrow="SAIMS MODULES"
        description="Hospitality POS is available today. Explore the platform roadmap for other business workflows."
      />
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <h2>The SAIMS platform roadmap</h2>
          </div>
          <ModulesGrid />
        </div>
      </section>
      <FinalCTA />
    </PublicLayout>
  );
}

export function PricingPage() {
  const data = usePublicContent();
  return (
    <PublicLayout renderSections={false}>
      <PageIntro
        title="A quote for your hospitality operation"
        eyebrow="QUOTE-BASED PRICING"
        description="Tell us about your outlets, workflows and rollout needs to request a tailored quotation."
      />
      <EditorialSections sections={data?.document.sections ?? []} />
      <FinalCTA />
    </PublicLayout>
  );
}

export function getContentPage(path: string): ContentPage {
  const page = contentPages.find((item) => item.path === path);
  if (!page) throw new Error("Missing content page: " + path);
  return page;
}
