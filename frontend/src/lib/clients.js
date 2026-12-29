// Purpose: every client in one place. The Clients page (/clients), the logo strip on /service and the About page read this list.
//   To add a client: put its logo in public/clients/page/<slug>.webp (and <slug>-dark.webp, a version that is clear on a dark
//   box, with `dark: true`), then copy one line below. `text` is the short line shown on hover, `c1` / `c2` the hover
//   colours, `k` the logo size (1 = normal). The balls on the home page have their own list in ClientShowcase.jsx.
export const CLIENTS = [
  { slug: "anil", name: "Anil Foods", text: "Vermicelli, noodles and everyday Indian foods, made since 1984.", c1: "#a34a06", c2: "#5a2305", w: 337, h: 360, k: 1.25, dark: true },
  { slug: "kingmakers", name: "KingMakers IAS Academy", text: "Coaching for UPSC and TNPSC civil services aspirants.", c1: "#1f4a9c", c2: "#0d2355", w: 451, h: 122, k: 1, dark: true },
  { slug: "makemytrip", name: "MakeMyTrip Thoraipakkam", text: "Flights, hotels and holiday packages from the Thoraipakkam store.", c1: "#c3201c", c2: "#5e0d12", w: 520, h: 232, k: 0.95, dark: true },
  { slug: "ssi", name: "SSI TMT Bars", text: "Fe 550 D grade TMT steel bars for homes and buildings.", c1: "#2f55b5", c2: "#142a66", w: 518, h: 296, k: 0.9, dark: true },
  { slug: "shaya", name: "Shaya", text: "Process and laboratory solutions built on innovation.", c1: "#8d2140", c2: "#3f0d22", w: 317, h: 360, k: 1.25, dark: true },
  { slug: "mahalakshmi", name: "Mahalakshmi Group of Institutions", text: "Engineering, technology and professional education since 2011.", c1: "#a3185a", c2: "#1c2260", w: 282, h: 360, k: 1.35, dark: true },
  { slug: "cubix", name: "Cubix Holidays", text: "Holiday packages and tours in India and abroad.", c1: "#12753f", c2: "#083d2c", w: 520, h: 163, k: 1, dark: true },
  { slug: "rixo", name: "Rixo Menswear", text: "Shirts, trousers and everyday fashion for men.", c1: "#a80f14", c2: "#470508", w: 520, h: 203, k: 0.92, dark: true },
  { slug: "st-joseph", name: "St. Joseph University", text: "Higher education that helps students be fully human, fully alive.", c1: "#4b1470", c2: "#210736", w: 353, h: 360, k: 1.3 },
  { slug: "polo", name: "Polo Adhesives", text: "Adhesives for woodwork, furniture and industrial use.", c1: "#b33a08", c2: "#571a02", w: 520, h: 299, k: 0.82, dark: true },
  { slug: "climate", name: "Climate Changers", text: "Climate control and cooling technology solutions.", c1: "#36529f", c2: "#18285a", w: 520, h: 130, k: 1, dark: true },
  { slug: "smit", name: "SMIT", text: "Sri Muthukumaran Institute of Technology, an engineering college in Chennai.", c1: "#7d1420", c2: "#36070d", w: 520, h: 160, k: 1, dark: true },
  { slug: "mani-mathew", name: "Mani Mathew", text: "Eye care and vision services.", c1: "#1a5f96", c2: "#0b2d55", w: 289, h: 200, k: 0.8 },
  { slug: "pioneer", name: "Pioneer", text: "One of our valued clients.", c1: "#0f3a9e", c2: "#071c55", w: 400, h: 395, k: 1.3, dark: true },
];

export const clientLogo = (client, dark = false) => `/clients/page/${client.slug}${dark && client.dark ? "-dark" : ""}.webp`;
