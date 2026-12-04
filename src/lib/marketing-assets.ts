const card = (name: string, alt: string) => ({
  image: `/marketing-assets/${name}.webp`,
  alt,
  width: 448,
  height: 320,
});
const wide = (name: string, alt: string) => ({
  image: `/marketing-assets/${name}.webp`,
  alt,
  width: 768,
  height: 512,
});

export const marketingAssets = {
  tables: card("feature-table-management", "Floor team preparing tables before restaurant service"),
  reservations: card("feature-reservations", "Restaurant host checking the reservation list"),
  orders: card("feature-orders", "Server entering a dine-in order at a touch terminal"),
  billing: card("feature-billing", "Cashier reviewing a receipt at the service counter"),
  reporting: card("feature-reporting", "Restaurant manager reviewing operational reports"),
  discounts: card("feature-discounts-taxes", "Hands checking a receipt beside a calculator"),
  permissions: card(
    "feature-permissions",
    "Supervisor helping a cashier at the restaurant terminal",
  ),
  guests: card("feature-guest-handling", "Waiter serving a guest in a warmly lit dining room"),
  stockMaster: card(
    "feature-menu-stock-master",
    "Organized supplies and inventory records in a hospitality storeroom",
  ),
  kitchen: card("feature-kitchen-tickets", "Chefs coordinating orders at the kitchen pass"),
  pos: card("module-pos", "Point-of-sale terminal at a dark blue restaurant counter"),
  pms: card("module-pms", "Receptionist at a hotel front desk"),
  inventory: card("module-inventory", "Hospitality storeroom shelves with boxed supplies"),
  payroll: card("module-payroll", "Hospitality team members reviewing staff schedules"),
  finance: card("module-finance", "Manager reviewing financial paperwork at a desk"),
  onboarding: card(
    "implementation-training",
    "Trainer showing restaurant staff how to use a service terminal",
  ),
  team: wide("about-team", "Restaurant floor and kitchen team meeting before service"),
  posPreview: wide(
    "pos-interface-demo",
    "Illustrative point-of-sale interface with menu tiles, order totals and billing controls",
  ),
  consultation: wide(
    "about-consultation",
    "Restaurant owner and implementation specialist reviewing a menu together",
  ),
  service: wide("about-service", "Waiter delivering a plated meal in a warmly lit restaurant"),
};

export const marketingAssetList = Object.values(marketingAssets);

export const introductionMedia = {
  source: "/marketing-assets/saims-introduction-demo.mp4",
  poster: "/marketing-assets/saims-video-poster.webp",
  captions: "/marketing-assets/saims-introduction-demo.vtt",
  transcript: [
    "SAIMS POS connects the dining floor, orders, billing and reporting in one hospitality workflow.",
    "Start the shift with reservations, table assignments and guest context.",
    "Capture orders and carry them through billing and settlement.",
    "Review sales, discounts and taxes after service.",
  ],
};
