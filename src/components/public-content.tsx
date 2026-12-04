import { createContext, useContext, type ReactNode } from "react";
import type { PublicDocument, PublicPageData } from "@/lib/cms-model";
import { marketingAssetList } from "@/lib/marketing-assets";

const PageContext = createContext<PublicPageData | null>(null);
export const usePublicContent = () => useContext(PageContext);
export function PublicContentProvider({
  value,
  children,
}: {
  value: PublicPageData;
  children: ReactNode;
}) {
  return <PageContext.Provider value={value}>{children}</PageContext.Provider>;
}

type PhotoProps = {
  image: string;
  alt: string;
  priority?: boolean;
  className?: string;
  sizes?: string;
};

export function MarketingPhoto({
  image,
  alt,
  priority = false,
  className,
  sizes = "(max-width: 640px) 95vw, 510px",
}: PhotoProps) {
  const hero = image === "/images/restaurant-hero.webp";
  const bundled = image.startsWith("/images/");
  const asset = marketingAssetList.find((item) => item.image === image);
  const srcSet = hero
    ? "/images/restaurant-hero-760.webp 760w, /images/restaurant-hero.webp 1536w"
    : bundled
      ? `${image.replace(".webp", "-320.webp")} 320w, ${image} 506w`
      : undefined;
  return (
    <img
      src={image}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      width={hero ? 1536 : (asset?.width ?? 506)}
      height={hero ? 1024 : (asset?.height ?? 506)}
      alt={alt}
      className={className}
      fetchPriority={priority ? "high" : undefined}
      loading={priority ? undefined : "lazy"}
      decoding="async"
    />
  );
}

export function EditorialSections({ sections }: { sections: PublicDocument["sections"] }) {
  if (!sections.length) return null;
  return (
    <section className="section editorial-section">
      <div className="container page-columns">
        {sections.map((item, index) => (
          <section key={index}>
            <h2>{item.heading}</h2>
            {item.body.split(/\n\s*\n/).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </section>
        ))}
      </div>
    </section>
  );
}
