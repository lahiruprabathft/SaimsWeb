import { createContext, useContext, type ReactNode } from "react";
import type { PublicDocument, PublicPageData, StudioImage } from "@/lib/cms-model";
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
  width?: number | undefined;
  height?: number | undefined;
  responsive?: boolean | undefined;
};

export function MarketingPhoto({
  image,
  alt,
  priority = false,
  className,
  width,
  height,
  responsive,
  sizes = "(max-width: 640px) 95vw, 510px",
}: PhotoProps) {
  const hero = image === "/images/restaurant-hero.webp";
  const bundled = image.startsWith("/images/");
  const asset = marketingAssetList.find((item) => item.image === image);
  const variants = responsive && width ? [480,960].filter((size) => size < width)
    .map((size) => `${image}?w=${size} ${size}w`).concat(`${image} ${width}w`).join(", ") : undefined;
  const srcSet = variants ?? (hero
    ? "/images/restaurant-hero-760.webp 760w, /images/restaurant-hero.webp 1536w"
    : bundled
      ? `${image.replace(".webp", "-320.webp")} 320w, ${image} 506w`
      : undefined);
  return (
    <img
      src={image}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      width={width ?? (hero ? 1536 : (asset?.width ?? 506))}
      height={height ?? (hero ? 1024 : (asset?.height ?? 506))}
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
            <ContentGallery images={item.images} />
          </section>
        ))}
      </div>
    </section>
  );
}

export function ContentGallery({ images }: { images?: StudioImage[] | undefined }) {
  if (!images?.length) return null;
  return <div className="cms-public-gallery">
    {images.map((asset, index) => <MarketingPhoto key={`${asset.image}-${index}`} {...asset} />)}
  </div>;
}

export function usePlacement(id: string, initial: StudioImage) {
  const data = usePublicContent();
  const images = data?.document.placements?.[id];
  return { primary: images?.[0] ?? initial, extra: images?.slice(1) };
}

export function PlacedImage({ id, initial, className }: { id: string; initial: StudioImage; className?: string }) {
  const { primary, extra } = usePlacement(id, initial);
  return <div className="placed-image">
    <MarketingPhoto {...primary} {...(className ? { className } : {})} />
    <ContentGallery images={extra} />
  </div>;
}
