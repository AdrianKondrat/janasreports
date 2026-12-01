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
  instagramUrl: "https://www.instagram.com/",
  author: "Jakub James Janas",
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

/** "Bruksela w 60 sekund" — fill `url` once episodes are published. */
export const shorts = [
  { title: "Lobbing to gra zespołowa", url: "" },
  { title: "Energia ponad gazem", url: "" },
  { title: "Tajwańskie inwestycje", url: "" },
  { title: "Prawa pracownicze z UE", url: "" },
  { title: "Deregulacja po unijnemu", url: "" },
  { title: "Jak działa trilog?", url: "" },
];
