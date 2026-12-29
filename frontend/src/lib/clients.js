// Purpose: every client in one place. The Clients page (/clients), the balls on the home page, the logo strip on /service
//   and the About page all read this list, so they always show the same companies.
//   To add a client: put its logos (no background) in public/clients/page/ and copy one line below.
//     <slug>.webp       the logo in its own colours, for white boxes and balls
//     <slug>-dark.webp  a version that is clear on a dark box (then add `dark: true`)
//     <slug>-mark.webp  the logo in plain white, shown on the black ball on hover (not needed with `badge: true`)
//   Order: the best-known brands first. To move a client, move its line up or down.
//   text = who they are and what they make, in one line (up to about 110 letters), c1 / c2 = the hover colours, w / h = the picture size, k = logo size (1 = normal),
//   badge = a round badge: it fills more of the ball. Vasanth & Co and St. Joseph keep their colours on hover.
export const CLIENTS = [
  { slug: "makemytrip", name: "MakeMyTrip Thoraipakkam", text: "The Thoraipakkam store of India's leading online travel company, for flights, hotels and holiday packages.", c1: "#c3201c", c2: "#5e0d12", w: 520, h: 232, k: 0.95, dark: true },
  { slug: "toyota", name: "Toyota", text: "A Japanese car maker known worldwide for reliable cars, SUVs and hybrid vehicles.", c1: "#c20f22", c2: "#4f0510", w: 397, h: 330, k: 1.2, dark: true },
  { slug: "amul", name: "Amul", text: "India's best-known dairy cooperative, owned by farmers, making milk, butter, cheese and ice cream.", c1: "#c4121a", c2: "#52060b", w: 480, h: 170, k: 1.12 },
  { slug: "pepsi", name: "Pepsi", text: "A global soft drink brand from PepsiCo, enjoyed by millions of people around the world.", c1: "#123c9c", c2: "#06184a", w: 142, h: 142, k: 1.3, dark: true, badge: true },
  { slug: "hyundai", name: "Hyundai", text: "A South Korean car maker with a large plant near Chennai, building cars and SUVs for India and export.", c1: "#1c4a92", c2: "#0a2048", w: 382, h: 226, k: 1.1, dark: true },
  { slug: "apollo", name: "Apollo Hospitals", text: "A hospital network founded in Chennai in 1983, with hospitals, clinics and pharmacies across India.", c1: "#05758f", c2: "#043544", w: 448, h: 330, k: 1.2, dark: true },
  { slug: "tvs", name: "TVS", text: "A Chennai-based manufacturer of motorcycles, scooters and three-wheelers for India and the world.", c1: "#24439c", c2: "#0e1d4d", w: 480, h: 88, k: 1.12, dark: true },
  { slug: "indianoil", name: "IndianOil", text: "A Government of India energy company supplying petrol, diesel, lubricants and Indane cooking gas.", c1: "#c25312", c2: "#0b1a55", w: 276, h: 330, k: 1.3, dark: true },
  { slug: "godrej", name: "Godrej", text: "An Indian business group founded in 1897, building locks, appliances, furniture and engineering products.", c1: "#8d1560", c2: "#3d0829", w: 480, h: 230, k: 1.1, dark: true },
  { slug: "panasonic", name: "Panasonic", text: "A Japanese electronics company making home appliances, air conditioners and business solutions.", c1: "#1d4fa8", c2: "#0a2150", w: 480, h: 76, k: 1.12, dark: true },
  { slug: "oppo", name: "OPPO", text: "A global technology brand that designs and builds smartphones and smart devices.", c1: "#08703a", c2: "#04321b", w: 480, h: 118, k: 1.12, dark: true },
  { slug: "rapido", name: "Rapido", text: "An Indian ride-hailing platform offering bike taxis, autos and cabs in cities across the country.", c1: "#8f6a00", c2: "#3a2b00", w: 480, h: 203, k: 1.12 },
  { slug: "casagrand", name: "Casagrand", text: "A Chennai-based real estate developer building apartments, villas and communities in South India.", c1: "#4b5470", c2: "#1c2132", w: 480, h: 116, k: 1.12, dark: true },
  { slug: "poorvika", name: "Poorvika", text: "A Chennai-based retail chain for mobiles, laptops, televisions and home appliances.", c1: "#bd4410", c2: "#561c05", w: 386, h: 330, k: 1.2 },
  { slug: "vasanth", name: "Vasanth & Co", text: "A Chennai-based retail chain founded in 1978, selling televisions, appliances and electronics.", c1: "#b80f1c", c2: "#4d060b", w: 331, h: 330, k: 1.3, badge: true, keep: true },
  { slug: "anil", name: "Anil Foods", text: "A Dindigul-based food company, established in 1984, making vermicelli, noodles and flours for South Indian homes.", c1: "#a34a06", c2: "#5a2305", w: 337, h: 360, k: 1.25, dark: true },
  { slug: "sleepwell", name: "Sleepwell", text: "An Indian comfort brand from Sheela Foam, making mattresses, pillows and foam products.", c1: "#0f6cae", c2: "#3a1c66", w: 480, h: 113, k: 1.12, dark: true },
  { slug: "ambuja", name: "Ambuja Cement", text: "An Adani Group company and one of India's major cement makers, for homes and infrastructure.", c1: "#2b4799", c2: "#421a56", w: 392, h: 330, k: 1.2, dark: true },
  { slug: "ramco", name: "Ramco Cements", text: "The flagship company of the Ramco Group, producing cement and construction products.", c1: "#1f449a", c2: "#5a1010", w: 480, h: 164, k: 1.12, dark: true },
  { slug: "dalmia", name: "Dalmia Bharat Cement", text: "One of India's oldest cement makers, supplying homes, roads and large infrastructure projects.", c1: "#1f7a3c", c2: "#123157", w: 480, h: 244, k: 1.1, dark: true },
  { slug: "bharathi", name: "Bharathi Cement", text: "A South Indian cement manufacturer, supplying homes, buildings and infrastructure projects.", c1: "#b8500f", c2: "#0f4a24", w: 165, h: 86, k: 1.1, dark: true },
  { slug: "gctp", name: "Greater Chennai Traffic Police", text: "The traffic wing of the Greater Chennai Police, managing city traffic and promoting road safety.", c1: "#0f1f78", c2: "#5e0713", w: 255, h: 330, k: 1.3, dark: true },
  { slug: "tntourism", name: "Tamil Nadu Tourism", text: "The tourism body of Tamil Nadu, promoting the state's temples, beaches, hills and heritage.", c1: "#4b2c8f", c2: "#8a2a1d", w: 360, h: 145, k: 1.12, dark: true },
  { slug: "loyola", name: "Loyola College", text: "An autonomous Jesuit college in Chennai, founded in 1925, for arts, science and commerce.", c1: "#1c3a78", c2: "#5b430a", w: 480, h: 68, k: 1.12, dark: true },
  { slug: "allen", name: "ALLEN", text: "A coaching institute from Kota that prepares students for JEE, NEET and Olympiads.", c1: "#2553a6", c2: "#0e2450", w: 219, h: 63, k: 1.12, dark: true },
  { slug: "kingmakers", name: "KingMakers IAS Academy", text: "A civil services academy established in 2013, training aspirants for UPSC and TNPSC exams.", c1: "#1f4a9c", c2: "#0d2355", w: 451, h: 122, k: 1, dark: true },
  { slug: "sims", name: "Symbiosis Institute of Management Studies", text: "A Pune-based management institute of the Symbiosis group, offering MBA programmes.", c1: "#b11a24", c2: "#4a080d", w: 480, h: 70, k: 1.12, dark: true },
  { slug: "kidzee", name: "Kidzee", text: "A preschool network from Zee Learn, with early learning centres across India.", c1: "#6a2b93", c2: "#2f0f45", w: 480, h: 169, k: 1.12, dark: true },
  { slug: "eurokids", name: "EuroKids", text: "An Indian preschool network offering playgroup, nursery and kindergarten programmes.", c1: "#3548a5", c2: "#161f52", w: 480, h: 194, k: 1.12, dark: true },
  { slug: "neuberg", name: "Neuberg Supratech", text: "An Ahmedabad-based pathology laboratory, established in 1999, for medical tests and diagnostics.", c1: "#5f3590", c2: "#7c3510", w: 310, h: 52, k: 1.12, dark: true },
  { slug: "mahalakshmi", name: "Mahalakshmi Group of Institutions", text: "An education group established in 2011, offering engineering, technology and professional courses.", c1: "#a3185a", c2: "#1c2260", w: 282, h: 360, k: 1.35, dark: true },
  { slug: "mvm", name: "Mahalakshmi Vidya Mandir", text: "A CBSE senior secondary school that prepares students up to Class 12.", c1: "#7a1a20", c2: "#1c1f55", w: 341, h: 75, k: 1.12, dark: true },
  { slug: "st-joseph", name: "St. Joseph University", text: "A university offering higher education that helps students be fully human, fully alive.", c1: "#4b1470", c2: "#210736", w: 353, h: 360, k: 1.3, badge: true, keep: true },
  { slug: "smit", name: "SMIT", text: "Sri Muthukumaran Institute of Technology, an engineering college in Chennai.", c1: "#7d1420", c2: "#36070d", w: 520, h: 160, k: 1, dark: true },
  { slug: "alpha", name: "Alpha Group of Institutions", text: "A Chennai-based education group founded in 1967, from preschool to postgraduate courses.", c1: "#1a4f3a", c2: "#132a52", w: 480, h: 59, k: 1.12, dark: true },
  { slug: "wondr", name: "Wondr Diamonds", text: "A South Indian jewellery brand that designs and makes lab-grown diamond jewellery.", c1: "#7d5f1d", c2: "#2c210a", w: 448, h: 330, k: 1.2, dark: true },
  { slug: "fresh2day", name: "Fresh2day", text: "A Chennai-based grocery chain for fresh fruits, vegetables and daily essentials.", c1: "#3a7f17", c2: "#7a3206", w: 247, h: 100, k: 1.12, dark: true },
  { slug: "rixo", name: "Rixo Menswear", text: "A menswear brand offering shirts, trousers and everyday fashion for men.", c1: "#a80f14", c2: "#470508", w: 520, h: 203, k: 0.92, dark: true },
  { slug: "ssi", name: "SSI TMT Bars", text: "A TMT steel brand producing Fe 550 D grade bars for strong homes and buildings.", c1: "#2f55b5", c2: "#142a66", w: 518, h: 296, k: 0.9, dark: true },
  { slug: "polo", name: "Polo Adhesives", text: "An adhesives brand making bonding products for woodwork, furniture and industry.", c1: "#b33a08", c2: "#571a02", w: 520, h: 299, k: 0.82, dark: true },
  { slug: "cubix", name: "Cubix Holidays", text: "A travel company planning holiday packages and tours in India and abroad.", c1: "#12753f", c2: "#083d2c", w: 520, h: 163, k: 1, dark: true },
  { slug: "diksha", name: "Diksha Eye Care", text: "An eye care clinic in Mylapore, Chennai, established in 1998.", c1: "#1b4e78", c2: "#0a2238", w: 175, h: 99, k: 1.1, dark: true },
  { slug: "mani-mathew", name: "Mani Mathew", text: "An eye care brand offering vision and eye health services.", c1: "#1a5f96", c2: "#0b2d55", w: 289, h: 200, k: 0.8 },
  { slug: "shaya", name: "Shaya", text: "A solutions company for process and laboratory work, built on innovation.", c1: "#8d2140", c2: "#3f0d22", w: 317, h: 360, k: 1.25, dark: true },
  { slug: "climate", name: "Climate Changers", text: "A technology company providing climate control and cooling solutions.", c1: "#36529f", c2: "#18285a", w: 520, h: 130, k: 1, dark: true },
  { slug: "healzone", name: "Heal Zone", text: "A healthcare brand offering medical and wellness services.", c1: "#1f7096", c2: "#2c5614", w: 480, h: 194, k: 1.12, dark: true },
  { slug: "leblanc", name: "Le Blanc", text: "A valued client of Clicktots Technologies.", c1: "#5e3a30", c2: "#26140f", w: 480, h: 190, k: 1.12, dark: true },
  { slug: "vbstudio", name: "VB Studio", text: "A valued client of Clicktots Technologies.", c1: "#7d4738", c2: "#331a13", w: 417, h: 330, k: 1.2, dark: true },
  { slug: "pioneer", name: "Pioneer", text: "A valued client of Clicktots Technologies.", c1: "#0f3a9e", c2: "#071c55", w: 400, h: 395, k: 1.3, dark: true },
];

export const clientLogo = (client, dark = false) => `/clients/page/${client.slug}${dark && client.dark ? "-dark" : ""}.webp`;
/** The logo for the black ball: plain white, or the badge in its own colours. */
export const clientMark = (client) => `/clients/page/${client.slug}${client.keep ? "" : "-mark"}.webp`;

/** <img onError={retryLogo}>: a logo whose download failed (weak network, site just updated) is asked for again,
 *  up to 4 times, instead of leaving an empty box until the visitor refreshes the page. */
export function retryLogo(e) {
  const img = e.currentTarget;
  const src = (img.getAttribute("src") || "").split("?")[0];
  const [last, count] = (img.dataset.retry || "").split("|");
  const n = last === src ? Number(count) + 1 : 1;
  if (!src || n > 4) return;
  img.dataset.retry = `${src}|${n}`;
  setTimeout(() => {
    // (day / night may have changed the picture in the meantime)
    if (img.isConnected && (img.getAttribute("src") || "").split("?")[0] === src) img.src = `${src}?r=${n}`;
  }, 700 * n);
}
