import { useId, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronDown,
  Menu,
  X,
  ChevronRight,
  Utensils,
  LayoutGrid,
  CalendarDays,
  Receipt,
  BarChart3,
  Tags,
  ShieldCheck,
  ShoppingBag,
  Building2,
  Package,
  Users,
  Wallet,
  Cloud,
  Database,
  Headphones,
  UserRound,
  Boxes,
  ChefHat,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { modules, features } from "@/lib/saims-content";
import { ContentGallery, EditorialSections, MarketingPhoto, usePlacement, usePublicContent } from "@/components/public-content";
import { initialSiteSettings } from "@/lib/cms-model";
import { featurePhotos, modulePhotos } from "@/lib/editorial-placements";
import { marketingAssets } from "@/lib/marketing-assets";
import { photography } from "@/lib/public-photography";
const featureMedia = {
  "table-management": { Icon: LayoutGrid },
  "table-reservations": { Icon: CalendarDays },
  "order-management": { Icon: ShoppingBag },
  "billing-settlement": { Icon: Receipt },
  "sales-reporting": { Icon: BarChart3 },
  "discounts-taxes": { Icon: Tags },
  "user-access-control": { Icon: ShieldCheck },
  "guest-handling": { Icon: UserRound },
  "menu-stock-master": { Icon: Boxes },
  "kitchen-order-tickets": { Icon: ChefHat },
};
const moduleMedia = {
  pos: {
    Icon: Utensils,
    label: "Point of Sale",
    copy: "Tables, reservations, orders, billing and reporting for hospitality teams.",
  },
  pms: {
    Icon: Building2,
    label: "Property Management",
    copy: "A planned module for hotel operations and guest stays.",
  },
  inventory: {
    Icon: Package,
    label: "Inventory",
    copy: "A planned module for inventory workflows and stock visibility.",
  },
  payroll: {
    Icon: Users,
    label: "Payroll",
    copy: "A planned module for payroll administration.",
  },
  finance: {
    Icon: Wallet,
    label: "Finance",
    copy: "A planned module for finance and accounting workflows.",
  },
};
const navigation = [
  {
    name: "Product",
    items: [
      ["SAIMS POS", "/products/pos"],
      ["Cloud platform", "/platform/cloud"],
      ["Security & access", "/platform/security"],
      ["Architecture", "/platform/architecture"],
      ["Pricing", "/pricing"],
    ],
  },
  {
    name: "Solutions",
    items: [
      ["Restaurants", "/solutions/restaurants"],
      ["Cafés", "/solutions/cafes"],
      ["Hotels & resorts", "/solutions/hospitality"],
    ],
  },
  { name: "Features", items: features.map((f) => [f.name, `/features/${f.slug}`]) },
  {
    name: "Modules",
    items: [["All modules", "/modules"], ...modules.map((m) => [m.name, `/modules/${m.slug}`])],
  },
  {
    name: "Resources",
    items: [
      ["Blog", "/blog"],
      ["Product updates", "/updates"],
      ["Implementation", "/implementation"],
      ["Support", "/support"],
      ["FAQ", "/faq"],
    ],
  },
  {
    name: "Company",
    items: [
      ["About SAIMS", "/about"],
      ["Contact", "/contact"],
    ],
  },
];
// All destinations have dedicated route files; catalog strings are resolved through Link's href handling.
export function SiteLink({
  to,
  children,
  className,
}: {
  to: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  );
}
export function Brand({ tag = false }: { tag?: boolean }) {
  const settings = usePublicContent()?.settings ?? initialSiteSettings;
  return (
    <SiteLink to="/" className="brand">
      <span className="brand-wordmark">
        <img src="/favicon.png" width={40} height={40} alt="" />
        <span>SAIMS</span>
      </span>
      {tag && settings.tagline && <span className="brand-tag">{settings.tagline}</span>}
    </SiteLink>
  );
}
export function Header() {
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const menuId = useId();

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand tag />
        <nav className="desktop-nav" aria-label="Main navigation">
          <SiteLink to="/" className="nav-trigger">
            Home
          </SiteLink>
          {navigation.map((group) => (
            <div
              className="nav-item"
              key={group.name}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && open === group.name) {
                  event.currentTarget.querySelector("button")?.focus();
                  setOpen(null);
                }
              }}
            >
              <button
                type="button"
                className="nav-trigger"
                aria-expanded={open === group.name}
                onClick={() => setOpen(open === group.name ? null : group.name)}
              >
                {group.name}
                <ChevronDown aria-hidden />
              </button>
              {open === group.name && (
                <div className="nav-dropdown" onClick={() => setOpen(null)}>
                  {group.items.map(
                    ([label, path]) =>
                      path && (
                        <SiteLink key={path} to={path}>
                          {label}
                        </SiteLink>
                      ),
                  )}
                </div>
              )}
            </div>
          ))}
        </nav>
        <Button asChild className="header-cta">
          <SiteLink to="/request-demo">
            Request a Demo
            <ArrowRight aria-hidden />
          </SiteLink>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="mobile-trigger"
          aria-label={mobile ? "Close menu" : "Open menu"}
          aria-expanded={mobile}
          aria-controls={mobile ? menuId : undefined}
          onClick={() => setMobile(!mobile)}
        >
          {mobile ? <X aria-hidden /> : <Menu aria-hidden />}
        </Button>
      </div>
      {mobile && (
        <nav
          className="mobile-menu"
          aria-label="Mobile navigation"
          id={menuId}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) setMobile(false);
          }}
        >
          <SiteLink to="/">Home</SiteLink>
          {navigation.map((group) => (
            <details key={group.name}>
              <summary>{group.name}</summary>
              {group.items.map(
                ([label, path]) =>
                  path && (
                    <SiteLink to={path} key={path}>
                      {label}
                    </SiteLink>
                  ),
              )}
            </details>
          ))}
          <Button asChild>
            <SiteLink to="/request-demo">
              Request a Demo
              <ArrowRight aria-hidden />
            </SiteLink>
          </Button>
        </nav>
      )}
    </header>
  );
}
export function Footer() {
  const settings = usePublicContent()?.settings ?? initialSiteSettings;
  const groups = [
    {
      name: "Product",
      items: [
        ["Point of Sale", "/products/pos"],
        ["Platform & modules", "/modules"],
        ["Cloud platform", "/platform/cloud"],
        ["Pricing", "/pricing"],
      ],
    },
    {
      name: "Solutions",
      items: [
        ["Restaurants", "/solutions/restaurants"],
        ["Cafés", "/solutions/cafes"],
        ["Hotels & resorts", "/solutions/hospitality"],
      ],
    },
    {
      name: "Resources",
      items: [
        ["Guides", "/blog"],
        ["Product updates", "/updates"],
        ["Implementation", "/implementation"],
        ["Support", "/support"],
        ["FAQ", "/faq"],
      ],
    },
    {
      name: "Company",
      items: [
        ["About SAIMS", "/about"],
        ["Contact us", "/contact"],
        ["Request a demo", "/request-demo"],
      ],
    },
  ] as const;
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-band">
          <div>
            <p>SAIMS FOR HOSPITALITY</p>
            <h2>Planning a rollout for your outlet?</h2>
          </div>
          <Button asChild className="gold-button">
            <SiteLink to="/pricing">
              Get a quote <ArrowRight aria-hidden />
            </SiteLink>
          </Button>
        </div>
        <div className="footer-grid">
          <div className="footer-intro">
            <Brand />
            <p>{settings.footerDescription}</p>
            {settings.email && (
              <a className="footer-contact" href={`mailto:${settings.email}`}>
                {settings.email}
              </a>
            )}
          </div>
          {groups.map(({ name, items }) => (
            <nav className="footer-group" key={name} aria-label={`Footer ${name.toLowerCase()}`}>
              <h3>{name}</h3>
              {items.map(([label, path]) => (
                <SiteLink key={path} to={path}>
                  {label}
                </SiteLink>
              ))}
            </nav>
          ))}
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} SAIMS</span>
          <div>
            <SiteLink to="/privacy-policy">Privacy Policy</SiteLink>
            <SiteLink to="/terms-and-conditions">Terms & Conditions</SiteLink>
          </div>
        </div>
      </div>
    </footer>
  );
}
export function PublicLayout({
  children,
  renderSections = true,
}: {
  children: ReactNode;
  renderSections?: boolean;
}) {
  const page = usePublicContent();
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Header />
      <main id="main-content">
        {children}
        {renderSections && page && <EditorialSections sections={page.document.sections} />}
        {Boolean(page?.document.placements?.["page-gallery"]?.length) && <div className="container cms-page-gallery">
          <ContentGallery images={page?.document.placements?.["page-gallery"]} />
        </div>}
      </main>
      <Footer />
    </>
  );
}
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="eyebrow">
      <span className="eyebrow-line" />
      {children}
    </div>
  );
}
export function FinalCTA() {
  return (
    <section className="final-cta">
      <div className="container">
        <div>
          <h2>
            Ready to simplify your
            <br />
            hospitality operations?
          </h2>
          <p>Let’s find the right starting point for your business.</p>
        </div>
        <Button asChild size="lg">
          <SiteLink to="/request-demo">
            Request a SAIMS Demo
            <ArrowRight />
          </SiteLink>
        </Button>
      </div>
    </section>
  );
}
export function PageIntro({
  title,
  eyebrow,
  description,
  cta = true,
}: {
  title: string;
  eyebrow: string;
  description: string;
  cta?: boolean;
}) {
  const page = usePublicContent();
  const content = page?.document;
  const articleRoot = page?.path.startsWith("/blog/")
    ? { name: "Guides", path: "/blog" }
    : page?.path.startsWith("/updates/")
      ? { name: "Updates", path: "/updates" }
      : null;
  return (
    <section className="page-intro">
      <div className={content?.image ? "container interior-intro" : "container"}>
        <div>
          <nav aria-label="Breadcrumb" className="breadcrumb">
            <SiteLink to="/">Home</SiteLink>
            <ChevronRight aria-hidden />
            {articleRoot && (
              <>
                <SiteLink to={articleRoot.path}>{articleRoot.name}</SiteLink>
                <ChevronRight aria-hidden />
              </>
            )}
            <span aria-current="page">{eyebrow.toLowerCase()}</span>
          </nav>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1>{content?.heading ?? title}</h1>
          <p className="section-description">{content?.intro ?? description}</p>
          {cta && (
            <div className="hero-actions">
              <Button asChild>
                <SiteLink to="/request-demo">
                  Request a Demo
                  <ArrowRight aria-hidden />
                </SiteLink>
              </Button>
            </div>
          )}
        </div>
        {(content?.cover?.image || content?.image) && (
          <div className="interior-photo">
            <MarketingPhoto
              image={content.cover?.image || content.image || ""}
              width={content.cover?.width} height={content.cover?.height} responsive={content.cover?.responsive}
              alt={content.cover?.alt ?? content.alt ?? ""}
              priority
              sizes="(max-width: 760px) 92vw, 450px"
            />
          </div>
        )}
      </div>
    </section>
  );
}
export function PosPreview() {
  const { primary, extra } = usePlacement("pos", marketingAssets.posPreview);
  return (
    <figure className="pos-showcase">
      <div className="pos-showcase-bar">
        <span>SAIMS POS</span>
        <span>{primary.image === marketingAssets.posPreview.image ? "Illustrative preview" : "POS preview"}</span>
      </div>
      <MarketingPhoto {...primary} sizes="(max-width: 800px) 95vw, 680px" />
      <figcaption>{primary.image === marketingAssets.posPreview.image ? "Concept image for the dine-in checkout workflow." : primary.alt}</figcaption>
      <ContentGallery images={extra} />
    </figure>
  );
}

export function FeaturesGrid({ limit, exclude }: { limit?: number; exclude?: string }) {
  const data = usePublicContent();
  const cards = data?.cardImages;
  return (
    <div className="feature-grid feature-gallery">
      {features
        .filter((item) => item.slug !== exclude)
        .slice(0, limit ?? features.length)
        .map((item) => {
          const { Icon } = featureMedia[item.slug];
          const placement = data?.document.placements?.["feature-" + item.slug];
          return (
            <SiteLink
              to={`/features/${item.slug}`}
              className="feature-item photo-card"
              key={item.slug}
            >
              <div className="photo-card-image">
                <MarketingPhoto {...(placement?.[0] ?? cards?.[`/features/${item.slug}`] ?? featurePhotos[item.slug])} alt="" />
              </div>
              <div className="photo-card-body">
                <div className="icon-box">
                  <Icon aria-hidden />
                </div>
                <h3>
                  {item.name}
                  <ArrowRight aria-hidden />
                </h3>
                <p>{item.description}</p>
                <ContentGallery images={placement?.slice(1)} />
              </div>
            </SiteLink>
          );
        })}
    </div>
  );
}
export function ModulesGrid() {
  const data = usePublicContent();
  const cards = data?.cardImages;
  return (
    <div className="module-grid module-gallery">
      {modules.map((item) => {
        const { Icon, label, copy } = moduleMedia[item.slug];
        const placement = data?.document.placements?.["module-" + item.slug];
        const available = item.status === "Available";
        return (
          <SiteLink
            to={`/modules/${item.slug}`}
            className={`module-item photo-card${available ? " available-module" : ""}`}
            key={item.slug}
          >
            <div className="photo-card-image">
              <MarketingPhoto {...(placement?.[0] ?? cards?.[`/modules/${item.slug}`] ?? modulePhotos[item.slug])} alt="" />
            </div>
            <div className="photo-card-body">
              <div className="module-card-meta">
                <Icon size={20} aria-hidden />
                <span className={`status ${available ? "available" : ""}`}>{item.status}</span>
              </div>
              <h3>{label}</h3>
              <p>{copy}</p>
              <ContentGallery images={placement?.slice(1)} />
              <span className="text-link">
                {available ? "Explore POS" : "View roadmap"} <ArrowRight aria-hidden />
              </span>
            </div>
          </SiteLink>
        );
      })}
    </div>
  );
}
export function Industries() {
  const data = usePublicContent();
  const slots = data?.document.placements;
  const ids = { restaurants: "restaurant", cafes: "cafe", hospitality: "hotel" } as const;
  const industries = [
    {
      name: "Restaurants",
      slug: "restaurants",
      text: "Manage table service from reservations and orders through billing.",
      photo: photography.restaurant,
    },
    {
      name: "Cafés",
      slug: "cafes",
      text: "Keep menus, order entry and billing organized through busy shifts.",
      photo: photography.cafe,
    },
    {
      name: "Hotels & resorts",
      slug: "hospitality",
      text: "Connect dining and food-service workflows at hotels and resorts.",
      photo: photography.hotel,
    },
  ] as const;
  return (
    <div className="industries">
      {industries.map((item) => (
        <SiteLink className="industry" key={item.slug} to={`/solutions/${item.slug}`}>
          <div className="industry-visual">
            <MarketingPhoto {...(slots?.[ids[item.slug]]?.[0] ?? data?.cardImages?.[`/solutions/${item.slug}`] ?? item.photo)} sizes="(max-width: 600px) 92vw, 350px" />
          </div>
          <h3>
            {item.name}
            <ArrowRight aria-hidden size={20} />
          </h3>
          <p>{item.text}</p>
          <ContentGallery images={slots?.[ids[item.slug]]?.slice(1)} />
        </SiteLink>
      ))}
    </div>
  );
}
export function CloudSection() {
  return (
    <section className="section cloud-band">
      <div className="container">
        <div>
          <Eyebrow>A CONNECTED FOUNDATION</Eyebrow>
          <h2>
            Built in the cloud.
            <br />
            Grounded in your business.
          </h2>
          <p className="section-description">
            A cloud-hosted platform designed to bring essential operations together, with a separate
            database for each customer business.
          </p>
          <SiteLink to="/platform/cloud" className="text-link text-teal mt-7">
            Explore the cloud platform
            <ArrowRight />
          </SiteLink>
        </div>
        <div className="cloud-list">
          {[
            {
              icon: Cloud,
              title: "Cloud-hosted platform",
              text: "Central access to connected POS workflows.",
            },
            {
              icon: Database,
              title: "A database for your business",
              text: "An architecture designed around separate customer databases.",
            },
            {
              icon: Headphones,
              title: "Supported from day one",
              text: "Configuration, onboarding, training and go-live assistance.",
            },
          ].map((x) => (
            <div key={x.title}>
              <x.icon />
              <div>
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
