/**
 * Site content. Sourced from the LinkedIn newsletter
 * "Przebijanie brukselskiej bańki" by Jakub James Janas.
 * Titles marked with "…" are teasers as published on the newsletter index —
 * replace them with the full headlines when available.
 */

export const site = {
  name: "Janas Reports",
  nameAccent: "EU",
  url: "https://janasreports.eu",
  domain: "janasreports.eu",
  newsletterUrl:
    "https://www.linkedin.com/newsletters/przebijanie-brukselskiej-ba%C5%84ki-7514217847607193600/",
  linkedinUrl: "https://be.linkedin.com/in/james-janas",
  instagramUrl: "https://www.instagram.com/janasreports.eu/",
  tiktokUrl: "https://www.tiktok.com/@janasreports.eu",
  author: "Jakub James Janas",
  /**
   * Offer page contact. Fill these in to switch the CTAs from "message on LinkedIn" to real booking:
   * - bookingUrl: Calendly / Cal.com / Google Calendar appointment link (15-minute intro call)
   * - email: opens a pre-filled brief email
   */
  bookingUrl: "",
  email: "",
} as const;

export type Interview = {
  slug: string;
  title: string;
  person: string;
  affiliation: string;
  date: string; // ISO
  url: string;
  topic: string;
};

export const featured = {
  slug: "przyborowicz-peih",
  title: "„W Brukseli nie mówię tylko o gazie, ale przede wszystkim…”",
  person: "Jakub Przyborowicz",
  affiliation: "PEIH",
  date: "2026-11-26",
  url: "https://pl.linkedin.com/pulse/jakub-przyborowicz-peih-w-brukseli-nie-m%C3%B3wi%C4%99-o-tylko-gazie-janas-exe8e",
  readingMinutes: 5,
  points: [
    "Jak branża energetyczna buduje pozycję Polski w unijnych negocjacjach.",
    "Dlaczego rozmowa o bezpieczeństwie energetycznym w Brukseli to dużo więcej niż gaz.",
  ],
};

export const interviews: Interview[] = [
  {
    slug: "kobosko",
    title: "Tajwan inwestuje w Polsce, a Wielki Brat…",
    person: "Michał Kobosko",
    affiliation: "Renew / Unia Centrum",
    date: "2026-11-19",
    topic: "Geopolityka",
    url: "https://pl.linkedin.com/pulse/micha%C5%82-kobosko-renewunia-centrum-tajwan-inwestuje-w-polsce-janas-xubaf",
  },
  {
    slug: "moleda-zdziech",
    title: "Lobbing to gra zespołowa. Nikogo w Brukseli nie obchodzą nasze kłótnie",
    person: "Prof. Małgorzata Molęda-Zdziech",
    affiliation: "SGH",
    date: "2026-11-12",
    topic: "Lobbing",
    url: "https://pl.linkedin.com/pulse/dr-hab-prof-sgh-mol%C4%99da-zdziech-lobbing-gra-zespo%C5%82owa-nikogo-janas-upzee",
  },
  {
    slug: "szymanski",
    title: "Gdyby nie Unia, wielu praw pracowniczych by nie było",
    person: "Mateusz Szymański",
    affiliation: "NSZZ Solidarność",
    date: "2026-11-03",
    topic: "Rynek pracy",
    url: "https://pl.linkedin.com/pulse/mateusz-szyma%C5%84ski-nszz-solidarno%C5%9B%C4%87-gdyby-nie-unia-wielu-janas-wg5ce",
  },
  {
    slug: "bigaj",
    title: "Jedną ręką zdejmuje się wymogi, drugą tworzy…",
    person: "Bartosz Bigaj",
    affiliation: "PIU w Brukseli",
    date: "2026-10-22",
    topic: "Regulacje",
    url: "https://pl.linkedin.com/pulse/bartosz-bigaj-piu-w-brukseli-jedn%C4%85-r%C4%99k%C4%85-zdejmuje-si%C4%99-wymogi-janas-5fk7e",
  },
];

export const analyses = [
  {
    part: "Część 1",
    title: "Co polski biznes naprawdę może w Brukseli? 5 wniosków z 5 rozmów zza kulis lobbingu",
    url: "https://pl.linkedin.com/pulse/co-polski-biznes-naprawd%C4%99-mo%C5%BCe-w-brukseli-cz%C4%99%C5%9B%C4%87-1-5-wniosk%C3%B3w-janas-s7sqe",
  },
  {
    part: "Część 2",
    title: "Co polski biznes naprawdę może w Brukseli? Kolejne 5 lekcji zza kulis lobbingu",
    url: "https://pl.linkedin.com/pulse/co-polski-biznes-naprawd%C4%99-mo%C5%BCe-w-brukseli-cz%C4%99%C5%9B%C4%87-2-kolejne-janas-qbjbe",
  },
];

/** TikTok videos from @janasreports.eu (no new ones planned for now), newest first (source: profile scrape, 2026-12-03). */
export const videos = [
  { title: "Zarządzamy unijnym ryzykiem", date: "2026-05-06", url: "https://www.tiktok.com/@janasreports.eu/video/7636713283327741206" },
  { title: "Jak Chiny rozgrywają Europę?", date: "2025-12-11", url: "https://www.tiktok.com/@janasreports.eu/video/7580775293917400322" },
  { title: "Chiny to już nie „tania fabryka”", date: "2025-12-10", url: "https://www.tiktok.com/@janasreports.eu/video/7580774327096724758" },
  { title: "Prawa człowieka w relacjach z Chinami", date: "2025-12-09", url: "https://www.tiktok.com/@janasreports.eu/video/7580772700570832150" },
  { title: "Dlaczego polityka UE wobec Chin jest tak skomplikowana?", date: "2025-12-08", url: "https://www.tiktok.com/@janasreports.eu/video/7580756063855709462" },
  { title: "Czy UE powinna zakazać TikToka?", date: "2025-12-07", url: "https://www.tiktok.com/@janasreports.eu/video/7580752548160638230" },
  { title: "Jaka strategia Polski wobec Chin?", date: "2025-12-06", url: "https://www.tiktok.com/@janasreports.eu/video/7580751431905381654" },
  { title: "Czy migracja uratuje rynek pracy w UE?", date: "2025-11-24", url: "https://www.tiktok.com/@janasreports.eu/video/7573035908329409794" },
  { title: "Wiek emerytalny kobiet i mężczyzn", date: "2025-11-23", url: "https://www.tiktok.com/@janasreports.eu/video/7573030051684355350" },
  { title: "Emerytura za 40 lat a kredyt hipoteczny", date: "2025-11-22", url: "https://www.tiktok.com/@janasreports.eu/video/7573027782091967766" },
  { title: "Jak społeczeństwo widzi dojrzałe kobiety?", date: "2025-11-21", url: "https://www.tiktok.com/@janasreports.eu/video/7573022410430106883" },
  { title: "Dlaczego młodzi nie chcą mieć dzieci?", date: "2025-11-20", url: "https://www.tiktok.com/@janasreports.eu/video/7573058989299141911" },
  { title: "Kto zapłaci za kryzys demograficzny?", date: "2025-11-19", url: "https://www.tiktok.com/@janasreports.eu/video/7573025864820985110" },
  { title: "Czy biurokracja zabija innowacyjność?", date: "2025-11-18", url: "https://www.tiktok.com/@janasreports.eu/video/7573092198833556758" },
  { title: "Czy UE uzależnia się od Pekinu?", date: "2025-11-17", url: "https://www.tiktok.com/@janasreports.eu/video/7573091231165713686" },
  { title: "Budżet UE: kto zapłaci za transformację?", date: "2025-11-16", url: "https://www.tiktok.com/@janasreports.eu/video/7573090043623918870" },
  { title: "Czy OZE to tylko klimat?", date: "2025-11-15", url: "https://www.tiktok.com/@janasreports.eu/video/7567384516944301314" },
  { title: "Skąd UE ma wziąć pieniądze na obronność?", date: "2025-11-14", url: "https://www.tiktok.com/@janasreports.eu/video/7567384049895902486" },
  { title: "Mercosur a polskie rolnictwo", date: "2025-11-13", url: "https://www.tiktok.com/@janasreports.eu/video/7567383439582760214" },
  { title: "Klimat czy konkurencyjność?", date: "2025-11-12", url: "https://www.tiktok.com/@janasreports.eu/video/7567382923641441558" },
  { title: "ETS i cel redukcji emisji o 90%", date: "2025-11-11", url: "https://www.tiktok.com/@janasreports.eu/video/7567382639393393942" },
  { title: "Bez stali nie ma przemysłu zbrojeniowego", date: "2025-11-10", url: "https://www.tiktok.com/@janasreports.eu/video/7567381702952193302" },
  { title: "Zielony Ład jako pole bitwy", date: "2025-11-09", url: "https://www.tiktok.com/@janasreports.eu/video/7567381120493358358" },
  { title: "Lobby chińskie a polityka klimatyczna", date: "2025-11-08", url: "https://www.tiktok.com/@janasreports.eu/video/7567380906319629590" },
  { title: "Kto zamyka polskie kopalnie?", date: "2025-11-07", url: "https://www.tiktok.com/@janasreports.eu/video/7567380536507895062" },
  { title: "Czy banki zamrożą nasze oszczędności?", date: "2025-11-06", url: "https://www.tiktok.com/@janasreports.eu/video/7567324937640332566" },
  { title: "Dlaczego PEPP okazał się klapą?", date: "2025-11-05", url: "https://www.tiktok.com/@janasreports.eu/video/7567324543988075798" },
  { title: "Czy nasze oszczędności sfinansują Europę?", date: "2025-11-04", url: "https://www.tiktok.com/@janasreports.eu/video/7566649294829145366" },
  { title: "Polska bezgotówkowa", date: "2025-11-02", url: "https://www.tiktok.com/@janasreports.eu/video/7566646289803300118" },
  { title: "Oszczędności emerytalne zamiast gotówki", date: "2025-11-01", url: "https://www.tiktok.com/@janasreports.eu/video/7566645178459524374" },
  { title: "Europejczycy trzymają majątek w gotówce", date: "2025-10-31", url: "https://www.tiktok.com/@janasreports.eu/video/7566644690921983254" },
  { title: "Trzyetapowy model życia jest martwy", date: "2025-10-30", url: "https://www.tiktok.com/@janasreports.eu/video/7566644126343630102" },
  { title: "Moja emerytura to ćwierć pensji", date: "2025-10-29", url: "https://www.tiktok.com/@janasreports.eu/video/7566626052856974614" },
];

/** Instagram posts and reels from @janasreports.eu (incl. collabs with The Parliament Magazine), source: profile scrape 2026-12-04. Cover file: src/assets/videos/ig-<code>.jpg. `lang` defaults to Polish. */
export const instagramPosts = [
  { title: "Rozmowa z Michałem Kobosko (Renew)", date: "2026-11-19", url: "https://www.instagram.com/p/Df7CDONjAlp/", kind: "post" },
  { title: "EU budget: the red lines", date: "2026-10-16", url: "https://www.instagram.com/p/Dejzb76KEgI/", kind: "reel", lang: "en" },
  { title: "Brussels Climate Week", date: "2026-10-12", url: "https://www.instagram.com/p/DeZV7fZIaG5/", kind: "reel", lang: "en" },
  { title: "Serbia’s new political era", date: "2026-10-26", url: "https://www.instagram.com/p/De9toMyqd8W/", kind: "reel", lang: "en" },
  { title: "Northern Ireland after Brexit", date: "2026-10-14", url: "https://www.instagram.com/p/Ded4mELKlxK/", kind: "reel", lang: "en" },
  { title: "What awaits Europe in 2027?", date: "2026-11-27", url: "https://www.instagram.com/p/DgPpAEcKXXH/", kind: "reel", lang: "en" },
  { title: "Chasing a Eurojob in the era of AI", date: "2026-10-21", url: "https://www.instagram.com/p/DewjgEYKcI-/", kind: "reel", lang: "en" },
  { title: "This week’s top stories", date: "2026-11-27", url: "https://www.instagram.com/p/DgP7LkLq1RB/", kind: "reel", lang: "en" },
  { title: "Someone stole my voice", date: "2026-06-15", url: "https://www.instagram.com/p/DZmKSfAsNSW/", kind: "reel", lang: "en" },
  { title: "Zarządzamy unijnym ryzykiem", date: "2026-05-06", url: "https://www.instagram.com/p/DX_hCsmsvNF/", kind: "reel" },
  { title: "From rapper to explainer", date: "2026-05-07", url: "https://www.instagram.com/p/DYC953DjL6d/", kind: "post", lang: "en" },
  { title: "Maybe it’s because I’m a Londoner", date: "2026-08-06", url: "https://www.instagram.com/p/DbtvGhssAhz/", kind: "post", lang: "en" },
  { title: "US midterms and policy on Ukraine", date: "2026-11-06", url: "https://www.instagram.com/p/DfZkAlVq2oo/", kind: "reel", lang: "en" },
];
