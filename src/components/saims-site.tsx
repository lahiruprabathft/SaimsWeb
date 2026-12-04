import { useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ChevronDown, Menu, X, ChevronRight, Utensils, LayoutGrid, CalendarDays, Receipt, BarChart3, Tags, ShieldCheck, ShoppingBag, Building2, Package, Users, Wallet, Cloud, Database, Headphones, Check, Layers, Network, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { modules, features } from '@/lib/saims-content';
import { EditorialSections, MarketingPhoto, usePublicContent } from '@/components/public-content';
import { initialSiteSettings } from '@/lib/cms-model';
import { photography } from '@/lib/public-photography';
export const featureIcons = [LayoutGrid, CalendarDays, ShoppingBag, Receipt, BarChart3, Tags, ShieldCheck];
export const moduleIcons = [Utensils, Building2, Package, Users, Wallet];
const navigation = [
 { name:'Product', items:[['SAIMS POS','/products/pos'],['Cloud platform','/platform/cloud'],['Security & access','/platform/security'],['Architecture','/platform/architecture']] },
 { name:'Solutions', items:[['Restaurants','/solutions/restaurants'],['Cafés','/solutions/cafes'],['Hotels & resorts','/solutions/hospitality']] },
 { name:'Features', items:features.map(f=>[f.name,`/features/${f.slug}`]) },
 { name:'Modules', items:[['All modules','/modules'],...modules.map(m=>[m.name,`/modules/${m.slug}`])] },
 { name:'Resources', items:[['Blog','/blog'],['Product updates','/updates'],['Implementation','/implementation'],['Support','/support'],['FAQ','/faq']] },
 { name:'Company', items:[['About SAIMS','/about'],['Contact','/contact']] },
];
// All destinations have dedicated route files; catalog strings are resolved through Link's href handling.
export function SiteLink({ to, children, className }: {to:string; children:ReactNode; className?:string}) { return <Link to={to} className={className}>{children}</Link>; }
export function Brand({tag=false}:{tag?:boolean}) { const settings=usePublicContent()?.settings ?? initialSiteSettings; return <SiteLink to="/" className="brand"><span className="brand-wordmark"><img src="/favicon.png" width={40} height={40} alt=""/><span>SAIMS</span></span>{tag&&settings.tagline&&<span className="brand-tag">{settings.tagline}</span>}</SiteLink>; }
export function Header() {
 const [open,setOpen]=useState<string|null>(null); const [mobile,setMobile]=useState(false);
 return <header className="site-header"><div className="container header-inner"><Brand tag/><nav className="desktop-nav" aria-label="Main navigation"><SiteLink to="/" className="nav-trigger">Home</SiteLink>{navigation.map(n=><div className="nav-item" key={n.name}><button className="nav-trigger" aria-expanded={open===n.name} onClick={()=>setOpen(open===n.name?null:n.name)} onKeyDown={e=>{if(e.key==='Escape')setOpen(null)}}>{n.name}<ChevronDown/></button>{open===n.name&&<div className="nav-dropdown" onClick={()=>setOpen(null)}>{n.items.map(([label,path])=>path&&<SiteLink key={path} to={path}>{label}</SiteLink>)}</div>}</div>)}</nav><Button asChild className="header-cta"><SiteLink to="/request-demo">Request a Demo<ArrowRight/></SiteLink></Button><Button variant="ghost" size="icon" className="mobile-trigger" aria-label={mobile?'Close menu':'Open menu'} onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</Button></div>{mobile&&<nav className="mobile-menu" aria-label="Mobile navigation" onClick={e=>{if((e.target as HTMLElement).closest('a'))setMobile(false)}}><SiteLink to="/">Home</SiteLink>{navigation.map(n=><details key={n.name}><summary>{n.name}</summary>{n.items.map(([label,path])=>path&&<SiteLink to={path} key={path}>{label}</SiteLink>)}</details>)}<Button asChild><SiteLink to="/request-demo">Request a Demo<ArrowRight/></SiteLink></Button></nav>}</header>;
}
export function Footer() { const settings=usePublicContent()?.settings ?? initialSiteSettings; const groups=[{name:'Product',items:[['Point of Sale','/products/pos'],['Platform & modules','/modules'],['Cloud platform','/platform/cloud'],['Security & access','/platform/security']]},{name:'Solutions',items:[['Restaurants','/solutions/restaurants'],['Cafés','/solutions/cafes'],['Hotels & resorts','/solutions/hospitality']]},{name:'Resources',items:[['Blog','/blog'],['Product updates','/updates'],['Implementation','/implementation'],['Support','/support'],['FAQ','/faq']]},{name:'Company',items:[['About SAIMS','/about'],['Contact us','/contact'],['Request a demo','/request-demo']]}];return <footer className="site-footer"><div className="container"><div className="footer-grid"><div className="footer-intro"><Brand/><p>{settings.footerDescription}</p><SiteLink to="/contact" className="text-link mt-5">Let’s talk<ArrowRight/></SiteLink></div>{groups.map(g=><div className="footer-group" key={g.name}><h3>{g.name}</h3>{g.items.map(([name,path])=>path&&<SiteLink key={path} to={path}>{name}</SiteLink>)}</div>)}</div><div className="footer-bottom"><span>© {new Date().getFullYear()} SAIMS. All rights reserved.</span><div><SiteLink to="/privacy-policy">Privacy Policy</SiteLink><SiteLink to="/terms-and-conditions">Terms & Conditions</SiteLink></div><span>Built for hospitality. Designed to connect.</span></div></div></footer>}
export function PublicLayout({children, renderSections = true}:{children:ReactNode; renderSections?:boolean}) {
  const page = usePublicContent();
  return <><a className="skip-link" href="#main-content">Skip to content</a><Header/><main id="main-content">{children}
    {renderSections && page && <EditorialSections sections={page.document.sections}/>}
  </main><Footer/></>;
}
export function Eyebrow({children}:{children:ReactNode}) {return <div className="eyebrow"><span className="eyebrow-line"/>{children}</div>}
export function FinalCTA() {return <section className="final-cta"><div className="container"><div><h2>Ready to simplify your<br/>hospitality operations?</h2><p>Let’s find the right starting point for your business.</p></div><Button asChild size="lg"><SiteLink to="/request-demo">Request a SAIMS Demo<ArrowRight/></SiteLink></Button></div></section>}
export function PageIntro({title,eyebrow,description,cta=true}:{title:string;eyebrow:string;description:string;cta?:boolean}) {
  const page = usePublicContent();
  const content = page?.document;
  const articleRoot = page?.path.startsWith("/blog/") ? {name:"Guides",path:"/blog"} : page?.path.startsWith("/updates/") ? {name:"Updates",path:"/updates"} : null;
  return <section className="page-intro"><div className={content?.image ? "container interior-intro" : "container"}>
    <div>
      <nav aria-label="Breadcrumb" className="breadcrumb"><SiteLink to="/">Home</SiteLink><ChevronRight aria-hidden/>{articleRoot && <><SiteLink to={articleRoot.path}>{articleRoot.name}</SiteLink><ChevronRight aria-hidden/></>}<span aria-current="page">{eyebrow.toLowerCase()}</span></nav>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1>{content?.heading ?? title}</h1>
      <p className="section-description">{content?.intro ?? description}</p>
      {cta && <div className="hero-actions"><Button asChild><SiteLink to="/request-demo">Request a Demo<ArrowRight aria-hidden/></SiteLink></Button></div>}
    </div>
    {content?.image && <div className="interior-photo"><MarketingPhoto image={content.image} alt={content.alt ?? ""} priority sizes="(max-width: 760px) 92vw, 450px"/></div>}
  </div></section>;
}
export function PosPreview() {
  return <div className="workflow-visual" aria-label="SAIMS point-of-sale workflow">
    <p>SAIMS POS workflow</p>
    <ol>
      <li><LayoutGrid aria-hidden/><span><strong>Manage the dining floor</strong>Tables, reservations and guests</span></li>
      <li><ShoppingBag aria-hidden/><span><strong>Take and organize orders</strong>Menus, items and connected order entry</span></li>
      <li><Receipt aria-hidden/><span><strong>Bill and settle</strong>Discounts, taxes and sales reporting</span></li>
    </ol>
  </div>;
}
export function FeaturesGrid({all=false}:{all?:boolean}) {return <div className="feature-grid">{features.slice(0,all?7:6).map((f,i)=>{const Icon=featureIcons[i]??LayoutGrid;return <SiteLink to={`/features/${f.slug}`} className="feature-item" key={f.slug}><div className="icon-box"><Icon/></div><h3>{f.name}<ArrowRight/></h3><p>{f.description}</p></SiteLink>})}</div>}
export function ModulesGrid() {return <div className="module-grid">{modules.map((m,i)=>{const Icon=moduleIcons[i]??Package;return <div className="module-item" key={m.slug}><Icon/><h3>{m.name}</h3><span className={`status ${m.status==='Available'?'available':''}`}>{m.status==='Available'&&<span>●</span>}{m.status}</span><p>{m.description}</p><SiteLink className="text-link" to={`/modules/${m.slug}`}>{m.status==='Available'?'Explore POS':'View roadmap'}<ArrowRight/></SiteLink></div>})}</div>}
export function Industries() {
  const industries = [
    {name:"Restaurants",slug:"restaurants",text:"Manage table service from reservations and orders through billing.",photo:photography.restaurant},
    {name:"Cafés",slug:"cafes",text:"Keep menus, order entry and billing organized through busy shifts.",photo:photography.cafe},
    {name:"Hotels & resorts",slug:"hospitality",text:"Connect dining and food-service workflows at hotels and resorts.",photo:photography.hotel},
  ];
  return <div className="industries">{industries.map((item) => <SiteLink className="industry" key={item.slug} to={`/solutions/${item.slug}`}>
    <div className="industry-visual"><MarketingPhoto {...item.photo} sizes="(max-width: 600px) 92vw, 350px"/></div>
    <h3>{item.name}<ArrowRight aria-hidden size={20}/></h3><p>{item.text}</p>
  </SiteLink>)}</div>;
}
export function CloudSection() {return <section className="section cloud-band"><div className="container"><div><Eyebrow>A CONNECTED FOUNDATION</Eyebrow><h2>Built in the cloud.<br/>Grounded in your business.</h2><p className="section-description">A cloud-hosted platform designed to bring essential operations together, with a separate database for each customer business.</p><SiteLink to="/platform/cloud" className="text-link text-teal mt-7">Explore the cloud platform<ArrowRight/></SiteLink></div><div className="cloud-list">{[{icon:Cloud,title:'Cloud-hosted platform',text:'Central access to connected POS workflows.'},{icon:Database,title:'A database for your business',text:'An architecture designed around separate customer databases.'},{icon:Headphones,title:'Supported from day one',text:'Configuration, onboarding, training and go-live assistance.'}].map(x=><div key={x.title}><x.icon/><div><h3>{x.title}</h3><p>{x.text}</p></div></div>)}</div></div></section>}
export const sharedIcons={Check,Layers,Network,ClipboardList};
