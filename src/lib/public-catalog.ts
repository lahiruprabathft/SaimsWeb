import { contentPages, features, modules } from "./saims-content";
import { routeMetadata } from "./route-metadata";
import type { DocumentContent } from "./cms-model";

import { photography } from "./public-photography";
import { marketingAssets } from "./marketing-assets";
const helps: Record<string, Partial<DocumentContent>> = {
  "/": {
    title: "Hospitality POS Software for Sri Lanka | SAIMS",
    description:
      "Cloud hospitality POS for restaurants, cafés, hotels and resorts. Manage tables, reservations, orders, billing and reporting with SAIMS.",
    heading: "Cloud POS for hospitality, from first order to final bill.",
    intro:
      "Connect tables, reservations, orders, billing and sales reporting in one system for restaurants, cafés and hotel dining teams.",
    ...photography.hero,
  },
  "/products/pos": {
    title: "Hospitality Point of Sale Software | SAIMS POS",
    heading: "A hospitality POS for front-of-house and daily reporting.",
    ...photography.counter,
  },
  "/solutions/restaurants": {
    title: "Restaurant POS Software in Sri Lanka | SAIMS",
    heading: "Restaurant POS built for dine-in service.",
    ...photography.restaurant,
    sections: [
      {
        heading: "Give the floor team a shared view",
        body: "Hosts can coordinate reservations and expected guests while servers work with orders tied to tables. In a demo, walk through a busy service from seating a party to handing its bill to the cashier.",
      },
      {
        heading: "Keep order entry and billing connected",
        body: "Organize menus, items and menu groups for the way your team takes orders. Review a sample bill with your discount rules, tax setup and settlement process before go-live.",
      },
      {
        heading: "Review the day with the right people",
        body: "Use sales, tax and discount reports to review activity. Give staff responsibilities through access controls and use manager authorization for workflows that require oversight.",
      },
    ],
  },
  "/solutions/cafes": {
    title: "Café POS Software for Orders & Billing | SAIMS",
    heading: "Café POS for menus, busy shifts and billing.",
    ...photography.cafe,
    sections: [
      {
        heading: "Set up the menu for quick order entry",
        body: "Group items the way staff look for them. Bring your actual menu and item names to the demonstration so the team can discuss how to set up frequently ordered drinks, meals and add-ons.",
      },
      {
        heading: "Keep billing consistent across shifts",
        body: "Review how your team moves from an order to a bill, applies approved discounts and records settlement. Set access around what a cashier, supervisor or owner needs to do.",
      },
      {
        heading: "Check daily sales without another spreadsheet",
        body: "Use sales reporting to review activity and plan follow-up with your team. Ask which reports match your current shift and end-of-day process.",
      },
    ],
  },
  "/solutions/hospitality": {
    title: "Hotel Restaurant & Resort POS Software | SAIMS",
    heading: "Point of sale for hotel restaurants and resorts.",
    ...photography.hotel,
  },
  "/about": {
    title: "About SAIMS | Hospitality POS for Sri Lanka",
    description:
      "Meet SAIMS, a cloud POS for Sri Lankan restaurants, cafés and hotel dining teams, with implementation and go-live support.",
    heading: "Hospitality software built around real service.",
    intro:
      "SAIMS stands for Sales and Inventory Management System. We’re building a connected hospitality platform, starting with the work that happens every day on the dining floor.",
    ...marketingAssets.team,
    sections: [
      {
        heading: "Built around hospitality",
        body: "Restaurants, cafés and hotel food-service outlets each run a different service rhythm. SAIMS starts with the shared work: tables, guest handling, order entry, billing and reporting.",
      },
      {
        heading: "A separate database for each customer",
        body: "SAIMS is cloud-hosted. Its multi-tenant architecture provides a separate database for each customer business. User roles and manager authorization support day-to-day operational oversight.",
      },
      {
        heading: "An available POS and a staged roadmap",
        body: "The operational focus today is SAIMS POS. Property Management, Inventory, Payroll and Finance are planned. Product updates explain availability as the platform develops.",
      },
    ],
  },
  "/contact": {
    description:
      "Contact SAIMS about hospitality POS, implementation, training or support for a restaurant, café or hotel.",
    heading: "Contact the SAIMS hospitality POS team",
    ...photography.manager,
  },
  "/request-demo": {
    description:
      "Request a SAIMS POS demo for your restaurant, café or hotel and see how table service, orders and billing work together.",
    heading: "Request a SAIMS hospitality POS demo",
    ...photography.counter,
  },
  "/implementation": {
    title: "Hospitality POS Implementation & Training | SAIMS",
    ...marketingAssets.consultation,
  },
  "/support": { title: "SAIMS POS Onboarding, Training & Support", ...photography.counter },
  "/platform/cloud": { title: "Cloud Hospitality POS Platform | SAIMS", ...photography.hotel },
  "/platform/security": {
    title: "POS User Roles & Manager Authorization | SAIMS",
    ...photography.manager,
  },
  "/platform/architecture": {
    title: "SAIMS Cloud Platform & Database Architecture",
    ...photography.hotel,
  },
  "/modules": { heading: "Available POS and planned SAIMS modules", ...photography.hotel },
  "/blog": { heading: "Hospitality POS guides and operations insights", ...photography.kitchen },
  "/updates": { heading: "SAIMS product updates and module availability", ...photography.counter },
  "/features/table-management": {
    title: "Restaurant Table Management Software | SAIMS",
    ...marketingAssets.tables,
    sections: [
      {
        heading: "Give hosts and floor staff the same table context",
        body: "See how your team can keep open orders connected to the right table. Bring your dining room layout to the demo and walk through seating, order entry and handoff to billing.",
      },
    ],
  },
  "/features/table-reservations": {
    title: "Restaurant Table Reservations Software | SAIMS",
    ...marketingAssets.reservations,
    sections: [
      {
        heading: "Plan for expected guests",
        body: "Keep reservation information close to the dine-in workflow. Ask the team to walk through how a reserved table is handled during a busy service and what information should move with the table.",
      },
    ],
  },
  "/features/order-management": {
    title: "Restaurant POS Order Management | SAIMS",
    ...marketingAssets.orders,
    sections: [
      {
        heading: "Take the order in context",
        body: "Use menu groups and items to support consistent order entry. During a demonstration, compare a typical dine-in order and a late item addition, then check how each appears at billing.",
      },
    ],
  },
  "/features/billing-settlement": {
    title: "Restaurant POS Billing & Settlement | SAIMS",
    ...marketingAssets.billing,
    sections: [
      {
        heading: "Review a bill from order to payment",
        body: "Check the original order, discounts, taxes and settlement in one example. Ask to see how your configured bill details relate to the reports used at the end of the shift.",
      },
    ],
  },
  "/features/discounts-taxes": {
    title: "POS Discount Controls & Tax Reporting | SAIMS",
    ...marketingAssets.discounts,
    sections: [
      {
        heading: "Bring your billing rules to implementation",
        body: "Share your current discount approval process and applicable tax configuration. Validate a sample transaction and its reporting before using new settings in live service.",
      },
    ],
  },
  "/features/sales-reporting": {
    title: "Hospitality POS Sales, Tax & Discount Reports | SAIMS",
    ...marketingAssets.reporting,
    sections: [
      {
        heading: "Build a consistent daily review",
        body: "Review sales, discounts and tax figures for the relevant business period. Use transaction-level questions to guide follow-up with the team, and confirm reporting and reconciliation during onboarding.",
      },
    ],
  },
  "/features/user-access-control": {
    title: "Restaurant POS User Access Controls | SAIMS",
    ...marketingAssets.permissions,
    sections: [
      {
        heading: "Match permissions to responsibilities",
        body: "List the actions your servers, cashiers and managers need. During setup, check which tasks each role should access and where manager authorization is required.",
      },
    ],
  },
  "/modules/pms": {
    ...marketingAssets.pms,
    sections: [
      {
        heading: "Hotel dining today and property management on the roadmap",
        body: "SAIMS POS supports the hotel's food-service operation. A separate Property Management System is planned for accommodation workflows.",
      },
    ],
  },
  "/modules/inventory": {
    ...marketingAssets.inventory,
    sections: [
      {
        heading: "Stock master in the available POS",
        body: "Stock master setup is available in the POS. A dedicated Inventory module for broader stock workflows is planned.",
      },
    ],
  },
  "/modules/payroll": {
    ...marketingAssets.payroll,
    sections: [
      {
        heading: "Operational permissions and planned payroll",
        body: "SAIMS POS supports staff access roles. Payroll is planned as a separate module for staff administration.",
      },
    ],
  },
  "/modules/finance": {
    ...marketingAssets.finance,
    sections: [
      {
        heading: "Daily POS reports and planned finance workflows",
        body: "Sales, discounts, taxes and settlement reports are available in SAIMS POS. The Finance module is on the roadmap.",
      },
    ],
  },
  "/modules/pos": {
    heading: "SAIMS Point of Sale is available",
    ...marketingAssets.pos,
    sections: [
      {
        heading: "Start with the module you can use today",
        body: "Deploy SAIMS POS for hospitality service and reporting. Talk through your outlets, staff roles and test scenarios to plan configuration and training.",
      },
    ],
  },
  "/privacy-policy": { noindex: true },
  "/terms-and-conditions": { noindex: true },
};

const defaults = Object.fromEntries(
  Object.entries(routeMetadata).map(([path, [title, description]]) => {
    const page = contentPages.find((entry) => entry.path === path);
    const feature = features.find((entry) => path === `/features/${entry.slug}`);
    const module = modules.find((entry) => path === `/modules/${entry.slug}`);
    const sections =
      page?.sections.map((heading, index) => ({ heading, body: page.paragraphs[index]! })) ?? [];
    const theme =
      feature?.slug === "order-management"
        ? photography.kitchen
        : feature?.slug.startsWith("table-")
          ? photography.restaurant
          : feature?.slug === "billing-settlement" || module?.slug === "pos"
            ? photography.counter
            : feature || module
              ? photography.manager
              : {};
    const entry: DocumentContent = {
      title,
      description,
      heading:
        page?.title ??
        feature?.name ??
        (module && `SAIMS ${module.name === "POS" ? "Point of Sale" : module.name}`) ??
        title.split(" | ")[0]!,
      intro: page?.description ?? feature?.detail ?? module?.description ?? description,
      sections,
      ...theme,
      ...helps[path],
    };
    return [path, entry];
  }),
);

export const publicCatalog: Record<string, DocumentContent> = {
  ...defaults,
  "/pricing": {
    title: "Hospitality POS Pricing & Quotes | SAIMS",
    description:
      "Request a quote for SAIMS hospitality POS based on your outlets, workflows, staff training and implementation needs.",
    heading: "Get a SAIMS POS quote for your operation.",
    intro:
      "SAIMS uses quote-based pricing. Share your outlet setup, daily workflow and implementation needs so we can discuss a suitable scope.",
    ...marketingAssets.consultation,
    sections: [
      {
        heading: "Tell us how you operate",
        body: "Share your business type, outlet count, how your team takes orders and what you want to review at the end of the day.",
      },
      {
        heading: "Check the scope in a demo",
        body: "Walk through your service model, billing rules and reporting requirements. Bring a sample menu and a sample bill with personal details removed.",
      },
      {
        heading: "Review implementation and support",
        body: "Discuss setup, staff training, go-live assistance and ongoing support. Your quote will reflect the agreed scope.",
      },
    ],
  },
  "/features/guest-handling": {
    title: "Guest Handling for Restaurant POS | SAIMS",
    description:
      "Manage guest details in context with table reservations and dine-in service using SAIMS hospitality POS.",
    heading: "Keep guest context with the table.",
    intro:
      "Give hosts and floor staff a shared starting point for expected guests, seating and table service.",
    ...marketingAssets.service,
    sections: [
      {
        heading: "Prepare for arriving parties",
        body: "Use reservation and table context to coordinate seating before a busy period. Test how the desk and floor team hand over guest details.",
      },
      {
        heading: "Continue service from the right table",
        body: "Keep the table and guest context connected to dine-in workflow as the team moves through order entry and billing.",
      },
    ],
  },
  "/features/menu-stock-master": {
    title: "Restaurant POS Menu & Stock Master Setup | SAIMS",
    description:
      "Organize restaurant menu groups, items and stock master records for consistent order entry in SAIMS POS.",
    heading: "Build the menu your team uses every day.",
    intro:
      "Organize menu groups, items and stock master records to support consistent lookup and daily order entry.",
    ...marketingAssets.inventory,
    sections: [
      {
        heading: "Make items easy to find",
        body: "Group drinks, meals and other items the way staff search for them. Validate the setup with your own menu and a few common orders.",
      },
      {
        heading: "Prepare a consistent master list",
        body: "Review item records during implementation and agree who will update them. A dedicated Inventory module for broader stock workflows is planned.",
      },
    ],
  },
  "/features/kitchen-order-tickets": {
    title: "Kitchen Order Tickets for Restaurants | SAIMS POS",
    description:
      "Use kitchen order tickets to communicate dine-in orders and discuss station printer setup during SAIMS POS implementation.",
    heading: "Send clear order details to the kitchen.",
    intro:
      "Use kitchen order tickets to pass preparation details from the point of sale to the right team.",
    ...marketingAssets.kitchen,
    sections: [
      {
        heading: "Plan the kitchen handoff",
        body: "Identify where each order should go. During setup, review your preparation stations, compatible printers and ticket layout.",
      },
      {
        heading: "Rehearse a real order",
        body: "Enter a sample table order with items from different preparation areas. Check the ticket content with the team before you go live.",
      },
    ],
  },
  "/blog/cafe-pos-rollout-checklist": {
    title: "Café POS Rollout Checklist | SAIMS",
    description:
      "Plan a café POS rollout around menus, billing rules, team training and the first live shift.",
    heading: "Prepare your café for a new POS.",
    intro:
      "Use the busiest stretch of your week as the model. The first test shift should look like the service your team actually runs.",
    ...marketingAssets.onboarding,
    sections: [
      {
        heading: "Build and test your menu",
        body: "Create your busiest categories first. Ask a barista or cashier to find and enter several familiar orders. Check item names and the final bill for each scenario.",
      },
      {
        heading: "Test exceptions with a supervisor",
        body: "Practise a corrected order and an approved discount before launch. Agree who can perform each action and who handles uncertain cases.",
      },
      {
        heading: "Agree how to close the shift",
        body: "Choose the sales and settlement figures to review after the first live shift. Record questions during service so the team can follow up during training.",
      },
    ],
  },
  "/blog/hotel-restaurant-pos-vs-pms": {
    title: "Hotel Restaurant POS vs Property Management System | SAIMS",
    description:
      "Understand which jobs belong to a hotel restaurant POS and which workflows typically belong to a property management system.",
    heading: "Hotel restaurant POS and PMS serve different teams.",
    intro:
      "The dining team and the accommodation team work with different transactions. Start by defining which part of the guest journey you want to improve.",
    ...marketingAssets.pms,
    sections: [
      {
        heading: "What the restaurant POS handles",
        body: "A restaurant POS supports food-service orders, reservations for dining, table service, bills, settlement and sales reporting at the outlet.",
      },
      {
        heading: "What a PMS typically handles",
        body: "A property management system typically supports room reservations, accommodation operations and front-desk workflows. A PMS is planned for SAIMS.",
      },
      {
        heading: "Define the boundary before procurement",
        body: "List the workflows that currently touch both teams. Ask each vendor to demonstrate the required process and confirm what is available in the current release.",
      },
    ],
  },
  "/faq": {
    title: "Hospitality POS Frequently Asked Questions | SAIMS",
    description:
      "Answers about SAIMS POS, restaurant and hotel dining workflows, onboarding, quote-based pricing and planned modules.",
    heading: "Frequently asked questions about SAIMS POS",
    intro:
      "Planning to change your point-of-sale system? Start with what SAIMS covers, how implementation works and what to bring to a demo.",
    ...photography.counter,
    sections: [
      {
        heading: "What can we use SAIMS for today?",
        body: "SAIMS POS supports dine-in tables, reservations, order entry, billing, settlement, guest handling, discounts, taxes and reporting. User permissions and manager authorization help you assign the right responsibilities.",
      },
      {
        heading: "Does SAIMS manage hotel room bookings today?",
        body: "SAIMS POS supports hotel dining operations. The Property Management System, Inventory, Payroll and Finance modules are planned.",
      },
      {
        heading: "How is SAIMS priced?",
        body: "Pricing is quote-based. Tell the team about the number of outlets, your workflows and implementation needs for a tailored quotation.",
      },
      {
        heading: "What should we prepare for the demo?",
        body: "Bring an example menu, a sample bill with personal details removed, and a short list of scenarios your floor staff, cashiers and managers handle. The demo can then follow a realistic service from order entry to reporting.",
      },
      {
        heading: "Is training and support available?",
        body: "SAIMS provides implementation, training, go-live assistance and post-launch support. The exact scope and arrangements are agreed with each business.",
      },
    ],
  },
  "/blog/restaurant-pos-evaluation-checklist": {
    title: "Restaurant POS Evaluation Checklist | SAIMS",
    description:
      "A hands-on restaurant POS checklist for order entry, billing, taxes, user permissions and go-live planning.",
    heading: "How to evaluate a restaurant POS before you buy",
    intro:
      "Ask each vendor to run the same service scenarios with your sample menu, outlet setup and staffing roles. That makes it easier to compare how the software handles your busiest shift.",
    ...photography.restaurant,
    sections: [
      {
        heading: "Start with a full table service",
        body: "Create a sample table reservation, seat the party and take an order. Ask the vendor to show how the cashier sees the same order at billing. Try at least one change during service and note who can approve it.",
      },
      {
        heading: "Run a sample bill with your own rules",
        body: "Use a sample order with your usual taxes and a typical discount. Ask where the amounts appear on the bill and how they surface in sales, discount and tax reporting. Use test data during the demo.",
      },
      {
        heading: "Agree on what happens before rollout",
        body: "Confirm who prepares the menu, validates the item setup, trains users and supports the first service. Decide what to test before switching over, and make sure staff know where to get help.",
      },
    ],
  },
  "/blog/table-service-workflow": {
    title: "Restaurant Table Service Workflow Guide | SAIMS",
    description:
      "Map your restaurant table service workflow from reservation and seating to order entry, billing and settlement.",
    heading: "A practical guide to restaurant table service",
    intro:
      "A smooth dining service depends on clear handoffs between hosts, floor staff, the kitchen and the cashier. Walk through a typical table with the team before changing your process.",
    ...photography.kitchen,
    sections: [
      {
        heading: "Reservation and seating",
        body: "Decide who owns the reservation list and when a table becomes available to seat. Agree how to handle a party that arrives early or stays longer than expected, especially on busy evenings.",
      },
      {
        heading: "Order entry and communication",
        body: "Give each order a clear table reference and make the expected handoff to the kitchen or service station explicit. Walk through late additions and item changes with the people who handle them.",
      },
      {
        heading: "Billing and settlement",
        body: "Assign responsibility for checking the bill, approving eligible discounts and settling the transaction. At close, review how those actions are reflected in reporting and record any exceptions.",
      },
    ],
  },
  "/blog/hospitality-sales-reporting": {
    title: "Restaurant Sales, Tax & Discount Reporting | SAIMS",
    description:
      "Build a daily restaurant reporting routine that connects sales, taxes, discounts and shift close.",
    heading: "What to review in restaurant sales reports",
    intro:
      "Use your reports to understand daily activity and follow up on exceptions. A short review routine makes reporting easier to use consistently across shifts.",
    ...photography.manager,
    sections: [
      {
        heading: "Agree on the reporting window",
        body: "Check which outlet and business date you are reviewing. An overnight service may cross midnight, so agree on the reporting window that matches your operational close.",
      },
      {
        heading: "Review discounts separately",
        body: "Look for unusual discount totals and follow up with the approving manager where appropriate. Compare like-for-like shifts before drawing conclusions about performance.",
      },
      {
        heading: "Keep tax and settlement checks distinct",
        body: "Compare expected tax and settlement totals with your approved records. If figures differ, trace the transaction back to the bill and any recorded adjustments. Have your finance team confirm applicable tax treatment.",
      },
    ],
  },
  "/updates/saims-pos-availability": {
    title: "SAIMS POS Availability & Module Roadmap | SAIMS",
    description:
      "SAIMS POS is available for hospitality operations. See what ships today and which modules are planned.",
    heading: "SAIMS POS is available for hospitality operations",
    intro:
      "The available POS covers dine-in service, table reservations, orders, billing, settlement and reporting for restaurants, cafés and hotel dining teams.",
    ...photography.hotel,
    sections: [
      {
        heading: "What is available today?",
        body: "The POS includes guest handling, menu and stock master setup, user access controls and manager authorization alongside service and reporting workflows.",
      },
      {
        heading: "What is on the roadmap?",
        body: "PMS, Inventory, Payroll and Finance are planned modules. Availability dates and commercial details will be shared as plans are confirmed.",
      },
    ],
  },
};

export const staticPagePaths = Object.keys(publicCatalog).filter(
  (path) => !/^\/(blog|updates)\//.test(path),
);
