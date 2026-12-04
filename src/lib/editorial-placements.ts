import { features, modules } from "./saims-content";
import { marketingAssets } from "./marketing-assets";
import { photography } from "./public-photography";
import type { StudioImage } from "./cms-model";

type Placement = { id: string; label: string; initial?: StudioImage };
export const featurePhotos = {
  "table-management": marketingAssets.tables,
  "table-reservations": marketingAssets.reservations,
  "order-management": marketingAssets.orders,
  "billing-settlement": marketingAssets.billing,
  "sales-reporting": marketingAssets.reporting,
  "discounts-taxes": marketingAssets.discounts,
  "user-access-control": marketingAssets.permissions,
  "guest-handling": marketingAssets.guests,
  "menu-stock-master": marketingAssets.stockMaster,
  "kitchen-order-tickets": marketingAssets.kitchen,
};
export const modulePhotos = {
  pos: marketingAssets.pos,
  pms: marketingAssets.pms,
  inventory: marketingAssets.inventory,
  payroll: marketingAssets.payroll,
  finance: marketingAssets.finance,
};
const coverGallery = { id: "page-gallery", label: "Additional page photos" };
const featurePlacement = (feature: typeof features[number]) =>
  ({ id: "feature-" + feature.slug, label: feature.name + " card", initial: featurePhotos[feature.slug] });
const modulePlacements = modules.map((module) =>
  ({ id: "module-" + module.slug, label: module.name + " card", initial: modulePhotos[module.slug] }));
const pos = { id: "pos", label: "POS product preview", initial: marketingAssets.posPreview };
export function placementsFor(path: string): Placement[] {
  if (path === "/") return [
    coverGallery, pos, ...features.map(featurePlacement), ...modulePlacements,
    { id: "onboarding", label: "Implementation & support photo", initial: marketingAssets.onboarding },
    { id: "restaurant", label: "Restaurant solution card", initial: photography.restaurant },
    { id: "cafe", label: "Café solution card", initial: photography.cafe },
    { id: "hotel", label: "Hotel solution card", initial: photography.hotel },
  ];
  if (path === "/about") return [
    coverGallery, { id: "story", label: "Why we built SAIMS photo", initial: marketingAssets.service },
    { id: "consultation", label: "How we work photo", initial: marketingAssets.consultation },
  ];
  if (path === "/implementation") return [coverGallery, { id: "onboarding", label: "Implementation & support photo", initial: marketingAssets.onboarding }];
  if (["/support", "/platform/cloud", "/platform/security", "/platform/architecture"].includes(path)) {
    return [coverGallery, { id: "service", label: "Plan for your property photo", initial: marketingAssets.service }];
  }
  if (path === "/modules") return [coverGallery, ...modulePlacements];
  if (path.startsWith("/features/")) return [coverGallery, pos, ...features.filter((item) => path !== "/features/" + item.slug).slice(0, 3).map(featurePlacement)];
  if (["/modules/pos", "/products/pos"].includes(path)) return [coverGallery, pos, ...features.map(featurePlacement)];
  if (path.startsWith("/solutions/")) return [coverGallery, pos];
  return [coverGallery];
}
export function documentGroup(path: string) {
  if (path === "/") return "homepage";
  if (path.startsWith("/features/")) return "features";
  if (path.startsWith("/solutions/")) return "solutions";
  if (path === "/modules" || path.startsWith("/modules/")) return "modules";
  if (path.startsWith("/blog/")) return "articles";
  if (path.startsWith("/updates/")) return "updates";
  return "pages";
}
