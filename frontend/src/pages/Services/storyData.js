// Purpose: The rocket story of every category and service page: joins the page's own phases (content/<category>.js)
//   with the icons below. `steps` = one icon per phase, `holo` = the three small icons floating over the picture.
import {
  BadgeCheck,
  Bot,
  Building2,
  ChartColumn,
  Clapperboard,
  ClipboardList,
  CodeXml,
  Compass,
  Database,
  FileText,
  Gauge,
  Handshake,
  Heart,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Lightbulb,
  Map,
  Megaphone,
  MessageCircle,
  Network,
  Newspaper,
  Package,
  Palette,
  PenTool,
  Plug,
  RefreshCw,
  Repeat,
  Rocket,
  Route,
  ScanSearch,
  Search,
  Shapes,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Star,
  Store,
  Target,
  TrendingUp,
  Type,
  Users,
  Wrench,
  Zap,
} from "lucide-react";

const ICONS = {
  "digital-marketing": { steps: [Search, Users, Target, Rocket, TrendingUp], holo: [Search, Megaphone, ChartColumn] },
  "branding": { steps: [Compass, Map, Palette, Layers, BadgeCheck], holo: [Shapes, Palette, Type] },
  "creative-services": { steps: [ClipboardList, Lightbulb, PenTool, Clapperboard, Share2], holo: [Lightbulb, Clapperboard, Heart] },
  "website-development": { steps: [ClipboardList, Network, LayoutTemplate, CodeXml, Rocket], holo: [CodeXml, Smartphone, Gauge] },
  "software-mobile-app-development": { steps: [ScanSearch, Network, LayoutTemplate, CodeXml, Wrench], holo: [Smartphone, CodeXml, Database] },
  "ai-automation": { steps: [ScanSearch, Lightbulb, Bot, Plug, RefreshCw], holo: [Bot, Zap, MessageCircle] },
  "data-analytics": { steps: [ClipboardList, Database, ChartColumn, LayoutDashboard, Compass], holo: [ChartColumn, Database, LayoutDashboard] },
  "ecommerce-management": { steps: [Store, Route, Package, Megaphone, Repeat], holo: [ShoppingCart, Package, Star] },
  "public-relations": { steps: [ScanSearch, Newspaper, FileText, Megaphone, ShieldCheck], holo: [Megaphone, Star, ShieldCheck] },
  "business-consulting": { steps: [Building2, Handshake, Search, Route, TrendingUp], holo: [Handshake, Lightbulb, TrendingUp] },
};

export const storyFor = (service) => {
  if (!service?.phases) return null;
  const icons = ICONS[service.hubCategory.slug];
  return {
    eyebrow: `Mission briefing · ${service.crumb}`,
    title: (service.isCategory ? service.headline : service.benefit || service.headline).replace(/\.$/, ""),
    holo: icons.holo,
    stages: service.stages,
    finale: service.isCategory
      ? { title: "Mission accomplished", text: service.headline }
      : { title: "Mission accomplished", text: service.benefit || service.headline },
    steps: service.phases.map((p, i) => ({
      short: p.badge,
      icon: icons.steps[i],
      mission: p.mission,
      line: p.line,
      how: p.how,
      team: p.team,
      image: p.image,
      avoid: i ? service.avoid[i - 1] : undefined,
    })),
  };
};
