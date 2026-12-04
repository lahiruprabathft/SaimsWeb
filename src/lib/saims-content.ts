export const modules = [
  {
    name: "POS",
    slug: "pos",
    status: "Available",
    description: "From the first order to the final settlement. Keep your service connected.",
  },
  {
    name: "PMS",
    slug: "pms",
    status: "Planned",
    description: "Property management is part of the SAIMS platform roadmap.",
  },
  {
    name: "Inventory",
    slug: "inventory",
    status: "Planned",
    description: "A dedicated inventory module is planned for future development.",
  },
  {
    name: "Payroll",
    slug: "payroll",
    status: "Planned",
    description: "Payroll management is a planned addition to the platform.",
  },
  {
    name: "Finance",
    slug: "finance",
    status: "Planned",
    description: "A dedicated finance module is on the product roadmap.",
  },
] as const;

export const features = [
  {
    slug: "table-management",
    name: "Table management",
    description: "Keep open orders and the dining-floor view tied to the right table.",
    detail:
      "Coordinate dine-in service with clear table management. Give your team a shared view of the dining floor and the orders associated with each table.",
  },
  {
    slug: "table-reservations",
    name: "Table reservations",
    description: "See expected parties and prepare for the next seating.",
    detail:
      "Manage table reservations alongside your hospitality workflows. Help your team prepare for expected guests and coordinate the service ahead.",
  },
  {
    slug: "order-management",
    name: "Order management",
    description: "Take orders using structured menus and organized order entry.",
    detail:
      "Process dine-in orders and keep service organized. Connect table activity, menu items and order handling in a single operational workflow.",
  },
  {
    slug: "billing-settlement",
    name: "Billing & settlement",
    description: "Review the bill, record settlement and complete the sale.",
    detail:
      "Move from orders to billing and settlement with a connected POS workflow. Handle discounts and taxes within the same operational system.",
  },
  {
    slug: "sales-reporting",
    name: "Sales reporting",
    description: "Review activity with sales, tax and discount reports.",
    detail:
      "Use sales and operational reports to review business activity. Give managers a clearer picture of day-to-day performance without relying on disconnected manual records.",
  },
  {
    slug: "discounts-taxes",
    name: "Discounts & taxes",
    description: "Apply configured rules and support manager approval.",
    detail:
      "Manage discounts and taxes as part of your billing workflow. Support consistent operational practices and manager oversight during service.",
  },
  {
    slug: "user-access-control",
    name: "User access control",
    description: "Assign staff permissions around front-of-house and manager responsibilities.",
    detail:
      "Organize POS access through user roles and operational controls. Manager authorization supports oversight of activities that require approval.",
  },
  {
    slug: "guest-handling",
    name: "Guest handling",
    description: "Keep guest context with the dining workflow, from reservation through service.",
    detail:
      "Help the front-of-house team connect guest details with table reservations and dine-in service.",
  },
  {
    slug: "menu-stock-master",
    name: "Menu & stock master",
    description: "Set up menu groups, items and stock master records for daily use.",
    detail:
      "Organize the menus and item records that staff rely on when taking an order. SAIMS POS includes stock master setup for the currently available workflows.",
  },
  {
    slug: "kitchen-order-tickets",
    name: "Kitchen order tickets",
    description: "Give the kitchen a clear ticket for the items it needs to prepare.",
    detail:
      "Kitchen order tickets help restaurants communicate a recorded order to preparation teams. Review station and printer setup during implementation.",
  },
] as const;

export const contentPages = [
  {
    path: "/about",
    title: "Built around the way hospitality works.",
    eyebrow: "ABOUT SAIMS",
    description:
      "SAIMS is a Sales and Inventory Management System designed to connect hospitality operations, starting with a focused, available POS module.",
    sections: [
      "A practical foundation",
      "A connected direction",
      "Local understanding. A broader perspective.",
    ],
    paragraphs: [
      "Hospitality teams need software that supports real service, not more disconnected processes. SAIMS brings tables, orders, billing and reporting into one POS workflow.",
      "The platform is being developed modularly. POS is available today; property management, inventory, payroll and finance are planned additions.",
      "Our initial focus is Sri Lanka. We are building a professional platform and implementation experience with the needs of restaurants, cafés, hotels and resorts in mind.",
    ],
  },
  {
    path: "/implementation",
    title: "A thoughtful start. A confident go-live.",
    eyebrow: "IMPLEMENTATION",
    description:
      "A practical, guided approach to introducing SAIMS to your business and your team.",
    sections: ["Understand your operation", "Configure and prepare", "Train, validate and go live"],
    paragraphs: [
      "We begin with consultation and requirements understanding, reviewing how your team works and what your POS needs to support.",
      "System configuration and master-data preparation establish the operational foundation for menus, items and users.",
      "User training, testing and validation come before go-live assistance. Post-implementation support helps your team settle into daily use.",
    ],
  },
  {
    path: "/support",
    title: "Support beyond the first day.",
    eyebrow: "CUSTOMER SUPPORT",
    description:
      "Implementation is only the beginning. SAIMS includes onboarding, training and post-implementation assistance.",
    sections: [
      "Help your team get comfortable",
      "Support daily operations",
      "Start a conversation",
    ],
    paragraphs: [
      "User training and go-live assistance help your team understand the workflows relevant to their roles.",
      "Post-implementation support is part of the SAIMS offering. Specific service arrangements are agreed during consultation; no response-time guarantees are implied.",
      "Use our contact page to discuss your requirements and the support arrangements appropriate for your business.",
    ],
  },
  {
    path: "/products/pos",
    title: "Great service starts with connected operations.",
    eyebrow: "SAIMS POINT OF SALE",
    description:
      "Tables, orders, billing and reporting. A hospitality POS that brings your daily workflows together.",
    sections: ["From table to settlement", "Your menu. Your workflow.", "Visibility and control"],
    paragraphs: [
      "Manage tables, reservations, guests and dine-in orders as connected parts of your restaurant operation.",
      "Maintain menus, items and menu groups, then handle billing, discounts, taxes and settlements through the POS.",
      "Sales reports, operational reporting, user roles and manager authorization support day-to-day business oversight.",
    ],
  },
  {
    path: "/solutions/restaurants",
    title: "Less friction. More room for great service.",
    eyebrow: "SAIMS FOR RESTAURANTS",
    description:
      "Connect your dining floor, orders and billing with a POS built around restaurant operations.",
    sections: [
      "An organized dining floor",
      "Orders that stay connected",
      "A clearer view for managers",
    ],
    paragraphs: [
      "Table management and reservations help your team coordinate dine-in activity and guest handling.",
      "Bring menu items, order processing and billing into one workflow instead of coordinating separate manual records.",
      "Review sales and operational reports, and use roles and manager authorization to support consistent service practices.",
    ],
  },
  {
    path: "/solutions/cafes",
    title: "Keep the day flowing.",
    eyebrow: "SAIMS FOR CAFÉS",
    description:
      "A connected POS foundation for café menus, orders, billing and daily sales visibility.",
    sections: [
      "Menus made manageable",
      "A connected service workflow",
      "Understand the daily picture",
    ],
    paragraphs: [
      "Organize your menu, items and menu groups in SAIMS, giving your team a structured foundation for order entry.",
      "Process orders, apply discounts and taxes, and manage billing and settlement in one POS system.",
      "Use sales and operational reporting to review activity, with user access controls that support your team structure.",
    ],
  },
  {
    path: "/solutions/hospitality",
    title: "Bring your hospitality operation together.",
    eyebrow: "HOTELS & RESORTS",
    description:
      "Support restaurant and dine-in operations within your hospitality business with SAIMS POS.",
    sections: [
      "A foundation for food service",
      "Oversight across daily workflows",
      "A platform with a roadmap",
    ],
    paragraphs: [
      "The available POS supports table management, reservations, guest handling, orders and settlements for hospitality food-service operations.",
      "Menu management, discounts, taxes and reporting give operational teams a consistent system for daily work.",
      "A separate property management module is planned. Hotel room bookings, accommodation workflows and PMS integrations are not represented as available functionality.",
    ],
  },
  {
    path: "/platform/cloud",
    title: "Your operations. Connected in the cloud.",
    eyebrow: "CLOUD PLATFORM",
    description:
      "SAIMS is a cloud-hosted hospitality management platform designed for central access to essential business workflows.",
    sections: [
      "A cloud-hosted foundation",
      "A separate database for each business",
      "An implementation-led approach",
    ],
    paragraphs: [
      "The cloud-hosted model brings the available POS workflows together within the SAIMS platform.",
      "The intended architecture supports multiple customer businesses, with a separate database for each customer.",
      "Configuration, onboarding and training are part of the offering. Connectivity requirements and deployment details are discussed during implementation.",
    ],
  },
  {
    path: "/platform/security",
    title: "Operational control, thoughtfully considered.",
    eyebrow: "SECURITY & ACCESS",
    description:
      "User roles, access control and manager authorization support responsible day-to-day POS use.",
    sections: ["Access appropriate to the role", "Manager oversight", "Discuss your requirements"],
    paragraphs: [
      "The POS includes user roles and access control, allowing operational access to align with team responsibilities.",
      "Manager authorization supports workflows requiring additional oversight.",
      "Ask about your specific security requirements during consultation. We do not claim certifications, audited compliance or security guarantees that have not been confirmed.",
    ],
  },
  {
    path: "/platform/architecture",
    title: "A modular foundation for what comes next.",
    eyebrow: "PLATFORM ARCHITECTURE",
    description:
      "A cloud-hosted platform with distinct customer databases and a carefully staged module roadmap.",
    sections: [
      "Customer separation by design",
      "Start with the available POS",
      "Expand through planned modules",
    ],
    paragraphs: [
      "The intended multi-customer architecture gives each customer business a separate database.",
      "POS is the currently completed operational module, covering essential hospitality sales and service workflows.",
      "PMS, Inventory, Payroll and Finance are planned. Future availability and integration details will be communicated as the platform develops.",
    ],
  },
  {
    path: "/privacy-policy",
    title: "Privacy policy",
    eyebrow: "LEGAL",
    description: "Our website privacy policy is awaiting business and legal approval.",
    sections: ["Policy under review", "Contact and demonstration requests", "Before publication"],
    paragraphs: [
      "A final policy will describe the website operator, information collected, purposes, retention periods and your rights. This page is not a finalized legal policy.",
      "Contact and demonstration request details will only be submitted once the website’s data services and policy are configured.",
      "The business must approve its privacy terms and provide a privacy contact before this website begins collecting personal information.",
    ],
  },
  {
    path: "/terms-and-conditions",
    title: "Terms & conditions",
    eyebrow: "LEGAL",
    description: "Website and service terms are awaiting business and legal approval.",
    sections: ["Terms under review", "Product availability", "Service agreements"],
    paragraphs: [
      "The final website terms must identify the service provider and applicable jurisdiction. This page is not a finalized contract.",
      "POS is available. Other modules are planned and do not constitute a promise of availability on a particular date.",
      "Implementation, support, pricing and commercial terms are agreed separately with the business.",
    ],
  },
] as const;
export type ContentPage = (typeof contentPages)[number];
