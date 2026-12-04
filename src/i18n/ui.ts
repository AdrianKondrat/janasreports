export const languages = { pl: "PL", en: "EN" } as const;
export type Lang = keyof typeof languages;

export const ui = {
  pl: {
    tagline: "Przebijanie brukselskiej bańki",
    metaDescription:
      "Jak polski biznes, instytucje oraz europosłowie i europosłanki radzą sobie w unijnej grze o miliardy i regulacje? Wywiady i analizy z Brukseli.",
    nav: { interviews: "Wywiady", video: "Wideo", knowledge: "Mapa wiedzy", newsletter: "Newsletter", collab: "Współpraca" },
    latest: "Najnowszy wywiad",
    minRead: "min czytania",
    readInterview: "Czytaj wywiad",
    nlTitle: "Zapisz się do newslettera",
    nlBody:
      "Czytają nas przedstawiciele instytucji UE, zarządów spółek i działów public affairs w Warszawie i Brukseli.",
    nlPlaceholder: "Twój adres e-mail",
    nlCta: "Zapisz się",
    nlInvalid: "Podaj poprawny adres e-mail.",
    nlRedirect: "Przekierowujemy do subskrypcji na LinkedIn…",
    weekly: "Co tydzień",
    recent: "Ostatnie wywiady",
    allInterviews: "Wszystkie wywiady",
    analyses: "Analizy",
    collabSection: "Moderacja i współpraca",
    collabTitle: "Szukasz moderatora panelu (PL/EN) albo masz temat z Brukseli?",
    collabTags: ["Moderacja paneli", "Wywiady wideo", "Tematy z UE"],
    collabBio:
      "Jakub Janas, dziennikarz i producent The Parliament Magazine, wcześniej Euronews oraz Investment & Pensions Europe.",
    contact: "Skontaktuj się",
    collabCta: "Zobacz ofertę",
    shorts: "Social media",
    soon: "Wkrótce",
    allVideos: "Wszystkie posty i wideo",
    socialIntro: "Posty i wideo z Instagrama i TikToka. Część materiałów jest po polsku, część po angielsku; każdy otwiera się na swojej platformie.",
    platform: "Platforma",
    filterPlatform: "Filtruj według platformy",
    all: "Wszystkie",
    followOn: "Obserwuj:",
    menu: "Menu",
  },
  en: {
    tagline: "Piercing the Brussels bubble",
    metaDescription:
      "How Polish business, institutions and MEPs play the EU game of billions and regulation. Interviews and analysis from Brussels.",
    nav: { interviews: "Interviews", video: "Video", knowledge: "Knowledge map", newsletter: "Newsletter", collab: "Work with me" },
    latest: "Latest interview",
    minRead: "min read",
    readInterview: "Read the interview",
    nlTitle: "Subscribe to the newsletter",
    nlBody:
      "Read by people in EU institutions, corporate boards and public affairs teams in Warsaw and Brussels.",
    nlPlaceholder: "Your email address",
    nlCta: "Subscribe",
    nlInvalid: "Please enter a valid email address.",
    nlRedirect: "Taking you to the LinkedIn subscription…",
    weekly: "Weekly",
    recent: "Recent interviews",
    allInterviews: "All interviews",
    analyses: "Analysis",
    collabSection: "Moderation & collaboration",
    collabTitle: "Looking for a panel moderator (PL/EN) or have a Brussels story?",
    collabTags: ["Panel moderation", "Video interviews", "EU affairs"],
    collabBio:
      "Jakub Janas, journalist and producer at The Parliament Magazine, formerly Euronews and Investment & Pensions Europe.",
    contact: "Get in touch",
    collabCta: "See what I offer",
    shorts: "Social media",
    soon: "Coming soon",
    allVideos: "All posts and videos",
    socialIntro: "Posts and videos from Instagram and TikTok. Some are in Polish, some in English; each opens on its own platform.",
    platform: "Platform",
    filterPlatform: "Filter by platform",
    all: "All",
    followOn: "Follow on:",
    menu: "Menu",
  },
} as const;

export type Dict = (typeof ui)[Lang];

export function formatDate(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(lang === "pl" ? "pl-PL" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}
