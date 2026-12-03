/**
 * Copy for the "Współpraca / Work with me" offer page (PL + EN).
 * DRAFT: written from what the site already says about Jakub (panel moderation, video interviews,
 * EU affairs, Brussels/Warsaw, PL/EN, The Parliament Magazine / Euronews / IPE). Anything about
 * turnaround, formats or approach should be confirmed with him before launch.
 */
import type { Lang } from "@/i18n/ui";

export type Offer = {
  id: string;
  icon: "mic" | "stage" | "video" | "newspaper";
  title: string;
  lead: string;
  forWho: string;
  includes: string[];
  formats: string;
};

type Copy = {
  path: string;
  meta: { title: string; description: string; ogAlt: string };
  crumbs: { home: string; here: string };
  hero: {
    kicker: string;
    title: string;
    lead: string;
    primary: string;
    primaryNoBooking: string;
    secondary: string;
    trust: string;
    cardTitle: string;
    cardPoints: string[];
    cardNote: string;
  };
  stats: { label: string }[];
  offersTitle: string;
  offersLead: string;
  offerCta: string;
  offers: Offer[];
  whyTitle: string;
  why: { title: string; body: string }[];
  proofTitle: string;
  proofLead: string;
  proofGuests: string;
  proofInterviews: string;
  proofVideos: string;
  processTitle: string;
  process: { title: string; body: string }[];
  briefTitle: string;
  briefLead: string;
  briefItems: string[];
  briefEmailSubject: string;
  briefEmailBody: string;
  briefResponse: string;
  faqTitle: string;
  faq: { q: string; a: string }[];
  finalTitle: string;
  finalBody: string;
  includesLabel: string;
  forWhoLabel: string;
  formatsLabel: string;
  stickyCta: string;
};

export const collab: Record<Lang, Copy> = {
  pl: {
    path: "/wspolpraca/",
    meta: {
      title: "Współpraca: moderator paneli, prowadzący, prelegent i reporter z Brukseli — Janas Reports EU",
      description:
        "Jakub Janas: moderacja paneli i debat o UE (PL/EN), wystąpienia, wideo-wywiady i reportaże z Brukseli. Dziennikarz The Parliament Magazine, wcześniej Euronews i IPE. Umów 15-minutową rozmowę.",
      ogAlt: "Współpraca z Jakubem Janasem — moderacja, wystąpienia, wideo, reportaże z Brukseli",
    },
    crumbs: { home: "Strona główna", here: "Współpraca" },
    hero: {
      kicker: "Współpraca",
      title: "Moderator, prowadzący i reporter z Brukseli. Po polsku i po angielsku.",
      lead:
        "Prowadzę panele, wystąpienia i wideo-rozmowy o unijnej polityce, regulacjach i pieniądzach, tak by publiczność wyszła z konkretami, a nie z komunikatem prasowym.",
      primary: "Umów 15-minutową rozmowę",
      primaryNoBooking: "Napisz do mnie na LinkedIn",
      secondary: "Zobacz, co oferuję",
      trust: "Dziennikarz i producent The Parliament Magazine · wcześniej Euronews oraz Investment & Pensions Europe",
      cardTitle: "Szybki start",
      cardPoints: [
        "Panele i debaty w Brukseli, Warszawie oraz online",
        "Praca w języku polskim lub angielskim",
        "Wycena po krótkiej rozmowie, bez zobowiązań",
      ],
      cardNote: "Odpowiadam w ciągu 2 dni roboczych.",
    },
    stats: [{ label: "wywiadów z liderami biznesu i instytucji" }, { label: "krótkich wideo o sprawach UE" }, { label: "języki pracy" }],
    offersTitle: "Co mogę dla Ciebie zrobić",
    offersLead: "Cztery formaty, jedna zasada: prosty język, ostre pytania, dobry przepływ rozmowy.",
    offerCta: "Zapytaj o ten format",
    includesLabel: "W cenie",
    forWhoLabel: "Dla kogo",
    formatsLabel: "Formaty",
    offers: [
      {
        id: "moderacja",
        icon: "mic",
        title: "Moderator paneli i debat",
        lead:
          "Prowadzę konferencje, debaty i rozmowy „fireside chat” o UE, biznesie i regulacjach. Pilnuję czasu, tempa i tego, żeby goście odpowiedzieli na pytanie, a nie na temat obok.",
        forWho: "Organizatorzy konferencji, izby i federacje branżowe, firmy, think tanki, instytucje.",
        includes: [
          "rozmowa z organizatorem i briefing panelistów przed wydarzeniem",
          "scenariusz, pytania i plan czasowy panelu",
          "prowadzenie na żywo, w tym pytania z sali",
          "krótkie podsumowanie po wydarzeniu (opcjonalnie)",
        ],
        formats: "Panel, debata, fireside chat, otwarcie lub zamknięcie konferencji, wydarzenie online lub hybrydowe.",
      },
      {
        id: "wystapienia",
        icon: "stage",
        title: "Prelegent i ekspert od „brukselskiej bańki”",
        lead:
          "Tłumaczę, jak naprawdę zapadają decyzje w UE i co z tego wynika dla polskich firm i instytucji: od lobbingu, przez regulacje, po finansowanie obronności i energetykę.",
        forWho: "Zarządy, zespoły public affairs i government relations, stowarzyszenia, uczelnie.",
        includes: [
          "wystąpienie dopasowane do branży i poziomu wiedzy publiczności",
          "przykłady z rozmów z liderami biznesu i instytucji",
          "czas na pytania, opcjonalnie slajdy lub materiał dla uczestników",
        ],
        formats: "Keynote (20–30 min), zamknięty briefing dla zarządu, warsztat, webinar.",
      },
      {
        id: "wideo",
        icon: "video",
        title: "Prowadzący wideo-wywiadów i serii eksperckich",
        lead:
          "Prowadzę rozmowy nagrywane dla Twojej organizacji: serie wywiadów, rozmowy z ekspertami i krótkie wideo, które wyjaśniają unijne tematy w minutę.",
        forWho: "Firmy, organizacje branżowe, instytucje i media, które chcą publikować wartościowe treści o UE.",
        includes: [
          "koncepcja serii i lista pytań",
          "prowadzenie rozmowy przed kamerą lub zdalnie",
          "wersja pełna i krótkie wycinki do mediów społecznościowych",
        ],
        formats: "Seria wywiadów, pojedyncza rozmowa, krótkie wideo (pion i poziom), nagranie na wydarzeniu.",
      },
      {
        id: "reportaz",
        icon: "newspaper",
        title: "Reporter z Brukseli",
        lead:
          "Relacjonuję wydarzenia, głosowania i konferencje w Brukseli i tłumaczę, co oznaczają dla polskiego odbiorcy. Pisany lub nagrany materiał z miejsca zdarzeń.",
        forWho: "Redakcje, firmy i organizacje, które potrzebują oczu i uszu w Brukseli.",
        includes: [
          "relacja lub reportaż z wydarzenia w Brukseli",
          "komentarz kontekstowy: kto stoi za decyzją i co dalej",
          "materiał po polsku lub angielsku, w uzgodnionym terminie",
        ],
        formats: "Relacja na żywo, reportaż wideo, analiza pisana, newsletter tematyczny.",
      },
    ],
    whyTitle: "Dlaczego warto ze mną pracować",
    why: [
      {
        title: "Jestem w Brukseli, nie piszę o niej z daleka",
        body: "Na co dzień pracuję w unijnym środowisku. Wiem, kto naprawdę wpływa na decyzje i o co pytać, żeby dostać odpowiedź.",
      },
      {
        title: "Dwa języki, jedna jakość",
        body: "Prowadzę rozmowy po polsku i po angielsku, także w panelach, w których obie wersje spotykają się na jednej scenie.",
      },
      {
        title: "Przygotowanie, które widać na scenie",
        body: "Czytam, rozmawiam z gośćmi przed wydarzeniem i układam pytania tak, by rozmowa miała początek, napięcie i wnioski.",
      },
    ],
    proofTitle: "Z kim rozmawiam",
    proofLead: "Dotychczas gościli u mnie przedstawiciele takich organizacji jak:",
    proofGuests: "i inni",
    proofInterviews: "Zobacz wywiady",
    proofVideos: "Zobacz wideo",
    processTitle: "Jak wygląda współpraca",
    process: [
      { title: "Krótka rozmowa", body: "15 minut: cel wydarzenia, publiczność, termin i format." },
      { title: "Propozycja", body: "W ciągu 2 dni roboczych dostajesz zakres, harmonogram i wycenę." },
      { title: "Przygotowanie", body: "Briefing gości, pytania, scenariusz. Wszystko uzgodnione przed dniem wydarzenia." },
      { title: "Wydarzenie i po nim", body: "Prowadzenie, a po wszystkim podsumowanie lub materiał do dalszego użycia." },
    ],
    briefTitle: "Zacznij od krótkiego briefu",
    briefLead: "Wystarczy kilka zdań. Im więcej szczegółów, tym szybciej wrócę z konkretną propozycją.",
    briefItems: [
      "Co to za wydarzenie lub projekt i kto jest publicznością?",
      "Data i miejsce (Bruksela, Warszawa, online?)",
      "Język: polski, angielski czy oba?",
      "Czas trwania i liczba panelistów",
      "Orientacyjny budżet, jeśli już go znasz",
    ],
    briefEmailSubject: "Zapytanie o współpracę",
    briefEmailBody:
      "Dzień dobry,\n\nChcę zapytać o współpracę.\n\nFormat (moderacja / wystąpienie / wideo / reportaż):\nWydarzenie i publiczność:\nData i miejsce:\nJęzyk:\nCzas trwania / liczba panelistów:\nBudżet (opcjonalnie):\n\nPozdrawiam",
    briefResponse: "Odpowiadam w ciągu 2 dni roboczych.",
    faqTitle: "Najczęstsze pytania",
    faq: [
      {
        q: "Ile kosztuje moderacja lub wystąpienie?",
        a: "Cena zależy od formatu, czasu przygotowania, miejsca i tego, czy potrzebny jest dojazd. Po 15-minutowej rozmowie dostajesz konkretną wycenę, bez zobowiązań.",
      },
      {
        q: "Na ile wcześniej trzeba się skontaktować?",
        a: "Im wcześniej, tym lepiej: idealnie 4–6 tygodni przed wydarzeniem. Pilne zapytania też warto wysłać, odpowiem, czy jestem w stanie je przyjąć.",
      },
      {
        q: "Czy prowadzisz wydarzenia online i hybrydowe?",
        a: "Tak. Poza Brukselą i Warszawą prowadzę rozmowy zdalnie, a po uzgodnieniu także w innych miastach.",
      },
      {
        q: "W jakim języku pracujesz?",
        a: "Po polsku i po angielsku. Język panelu ustalamy w briefie, możliwe są też wydarzenia dwujęzyczne.",
      },
      {
        q: "Jakimi tematami się zajmujesz?",
        a: "Polityką i regulacjami UE, lobbingiem, finansami i bankowością, energetyką i klimatem, obronnością, rynkiem pracy, technologiami oraz relacjami UE z Chinami i innymi partnerami.",
      },
      {
        q: "Czy mogę ustalić pytania z wyprzedzeniem?",
        a: "Tak. Ustalamy zakres tematów i kluczowe pytania z organizatorem, ale zachowuję niezależność redakcyjną i prawo do pytań uzupełniających.",
      },
    ],
    finalTitle: "Masz wydarzenie, projekt albo temat z Brukseli?",
    finalBody: "Opowiedz mi o nim w 15 minut. Dopasuję format i wrócę z propozycją.",
    stickyCta: "Umów rozmowę",
  },
  en: {
    path: "/en/work-with-me/",
    meta: {
      title: "Work with me: panel moderator, host, speaker and Brussels reporter — Janas Reports EU",
      description:
        "Jakub Janas: moderation of EU panels and debates (PL/EN), keynotes, video interviews and reporting from Brussels. Journalist at The Parliament Magazine, formerly Euronews and IPE. Book a 15-minute call.",
      ogAlt: "Work with Jakub Janas: moderation, speaking, video and reporting from Brussels",
    },
    crumbs: { home: "Home", here: "Work with me" },
    hero: {
      kicker: "Work with me",
      title: "Moderator, host and reporter in Brussels. In Polish and English.",
      lead:
        "I host panels, talks and video conversations on EU policy, regulation and money, so your audience leaves with substance, not a press release.",
      primary: "Book a 15-minute call",
      primaryNoBooking: "Message me on LinkedIn",
      secondary: "See what I offer",
      trust: "Journalist and producer at The Parliament Magazine · formerly Euronews and Investment & Pensions Europe",
      cardTitle: "Quick start",
      cardPoints: [
        "Panels and debates in Brussels, Warsaw and online",
        "Working in Polish or English",
        "A quote after a short call, no strings attached",
      ],
      cardNote: "I reply within 2 working days.",
    },
    stats: [{ label: "interviews with business and institutional leaders" }, { label: "short videos on EU affairs" }, { label: "working languages" }],
    offersTitle: "How I can help",
    offersLead: "Four formats, one principle: plain language, sharp questions, a conversation that flows.",
    offerCta: "Ask about this format",
    includesLabel: "Included",
    forWhoLabel: "Best for",
    formatsLabel: "Formats",
    offers: [
      {
        id: "moderation",
        icon: "mic",
        title: "Panel and debate moderator",
        lead:
          "I host conferences, debates and fireside chats on the EU, business and regulation. I keep time, pace and make sure guests answer the question, not the one next to it.",
        forWho: "Conference organisers, trade bodies and federations, companies, think tanks, institutions.",
        includes: [
          "call with the organiser and a briefing for panellists before the event",
          "run of show, questions and a timing plan for the panel",
          "live hosting, including audience questions",
          "short follow-up summary (optional)",
        ],
        formats: "Panel, debate, fireside chat, conference opening or closing, online or hybrid event.",
      },
      {
        id: "speaking",
        icon: "stage",
        title: "Speaker and guide to the “Brussels bubble”",
        lead:
          "I explain how decisions are really made in the EU and what that means for Polish companies and institutions: from lobbying and regulation to defence financing and energy.",
        forWho: "Management boards, public affairs and government relations teams, associations, universities.",
        includes: [
          "a talk tailored to your sector and the audience's level of knowledge",
          "examples drawn from conversations with business and institutional leaders",
          "time for questions, optional slides or a handout for attendees",
        ],
        formats: "Keynote (20–30 min), closed board briefing, workshop, webinar.",
      },
      {
        id: "video",
        icon: "video",
        title: "Host of video interviews and expert series",
        lead:
          "I host recorded conversations for your organisation: interview series, expert talks and short videos that explain an EU topic in a minute.",
        forWho: "Companies, trade bodies, institutions and media who want to publish valuable EU content.",
        includes: [
          "series concept and interview questions",
          "hosting the conversation on camera or remotely",
          "a full version plus short cut-downs for social media",
        ],
        formats: "Interview series, single conversation, short video (vertical and horizontal), recording at an event.",
      },
      {
        id: "reporting",
        icon: "newspaper",
        title: "Reporter in Brussels",
        lead:
          "I cover events, votes and conferences in Brussels and explain what they mean for a Polish audience. Written or recorded material from where it happens.",
        forWho: "Newsrooms, companies and organisations that need eyes and ears in Brussels.",
        includes: [
          "report or reportage from an event in Brussels",
          "context: who is behind the decision and what happens next",
          "material in Polish or English, delivered on the agreed deadline",
        ],
        formats: "Live coverage, video report, written analysis, topical newsletter.",
      },
    ],
    whyTitle: "Why work with me",
    why: [
      {
        title: "I'm in Brussels, not writing about it from afar",
        body: "I work in the EU environment every day. I know who really shapes decisions and what to ask to get an answer.",
      },
      {
        title: "Two languages, one standard",
        body: "I host in Polish and in English, including panels where both meet on one stage.",
      },
      {
        title: "Preparation you can see on stage",
        body: "I read up, talk to guests beforehand and shape the questions so the conversation has an opening, tension and takeaways.",
      },
    ],
    proofTitle: "Who I talk to",
    proofLead: "Guests so far have come from organisations such as:",
    proofGuests: "and others",
    proofInterviews: "See the interviews",
    proofVideos: "See the videos",
    processTitle: "How we work together",
    process: [
      { title: "Short call", body: "15 minutes: purpose of the event, audience, date and format." },
      { title: "Proposal", body: "Within 2 working days you get scope, timeline and a quote." },
      { title: "Preparation", body: "Guest briefing, questions, run of show. All agreed before the day." },
      { title: "Event and after", body: "Hosting, then a summary or material you can reuse." },
    ],
    briefTitle: "Start with a short brief",
    briefLead: "A few sentences is enough. The more detail, the faster I come back with a concrete proposal.",
    briefItems: [
      "What is the event or project, and who is the audience?",
      "Date and place (Brussels, Warsaw, online?)",
      "Language: Polish, English or both?",
      "Length and number of panellists",
      "Rough budget, if you already have one",
    ],
    briefEmailSubject: "Collaboration enquiry",
    briefEmailBody:
      "Hello,\n\nI'd like to ask about working together.\n\nFormat (moderation / speaking / video / reporting):\nEvent and audience:\nDate and place:\nLanguage:\nLength / number of panellists:\nBudget (optional):\n\nBest regards",
    briefResponse: "I reply within 2 working days.",
    faqTitle: "Frequently asked questions",
    faq: [
      {
        q: "How much does moderation or a talk cost?",
        a: "The price depends on format, preparation time, location and whether travel is needed. After a 15-minute call you get a concrete quote, no strings attached.",
      },
      {
        q: "How far ahead should I get in touch?",
        a: "The earlier the better: ideally 4–6 weeks before the event. Urgent requests are welcome too, I'll tell you whether I can take them on.",
      },
      {
        q: "Do you host online and hybrid events?",
        a: "Yes. Besides Brussels and Warsaw I host remotely, and in other cities by arrangement.",
      },
      {
        q: "What language do you work in?",
        a: "Polish and English. We settle the panel language in the brief; bilingual events are possible.",
      },
      {
        q: "What topics do you cover?",
        a: "EU policy and regulation, lobbying, finance and banking, energy and climate, defence, labour markets, technology, and the EU's relations with China and other partners.",
      },
      {
        q: "Can we agree the questions in advance?",
        a: "Yes. We agree the scope and key questions with the organiser, but I keep editorial independence and the right to ask follow-ups.",
      },
    ],
    finalTitle: "Have an event, a project or a Brussels story?",
    finalBody: "Tell me about it in 15 minutes. I'll shape the format and come back with a proposal.",
    stickyCta: "Book a call",
  },
};
