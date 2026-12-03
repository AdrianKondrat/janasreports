/** Copy for the newsletter page (PL + EN). Draft wording — confirm with Jakub before launch. */
import type { Lang } from "@/i18n/ui";

export const newsletter = {
  pl: {
    path: "/newsletter/",
    meta: {
      title: "Newsletter — Janas Reports EU",
      description:
        "Każdy nowy wywiad i analiza z Brukseli prosto na Twoją skrzynkę. Bez spamu, bez harmonogramu — tylko wtedy, gdy jest co czytać.",
    },
    crumbs: { home: "Strona główna", here: "Newsletter" },
    kicker: "Newsletter",
    title: "Nie przegap żadnego wywiadu z Brukseli",
    lead: "Zostaw adres e-mail, a kiedy tylko opublikuję nowy wywiad lub analizę, dostaniesz ją w jednej wiadomości: tytuł, zdjęcie, krótkie streszczenie i link do pełnej rozmowy.",
    form: { title: "Zapisz się za darmo", note: "Bez spamu. Wypiszesz się jednym kliknięciem." },
    consent:
      "Zapisując się, zgadzasz się na otrzymywanie wiadomości e-mail od Janas Reports EU. Adres przechowujemy w narzędziu MailerLite i używamy wyłącznie do wysyłki newslettera. Możesz zrezygnować w każdej chwili.",
    successTitle: "Gotowe! Sprawdź skrzynkę i potwierdź zapis.",
    getTitle: "Co dostaniesz",
    get: [
      { title: "Każdy nowy wywiad", body: "Wiadomość wysyłana automatycznie, gdy tylko wywiad pojawi się na stronie — nie musisz niczego sprawdzać." },
      { title: "Tylko to, co nowe", body: "Żadnego stałego harmonogramu ani wypełniaczy. Jedna wiadomość = jeden wywiad lub analiza." },
      { title: "Po polsku lub po angielsku", body: "Wybierz wersję językową, w której chcesz czytać. Każdą możesz zmienić w stopce wiadomości." },
    ],
    stepsTitle: "Jak to działa",
    steps: [
      { title: "Wpisz e-mail", body: "Powyżej, w formularzu. Zajmuje 10 sekund." },
      { title: "Potwierdź zapis", body: "Wyślemy jedną wiadomość z linkiem potwierdzającym. Sprawdź też folder ze spamem." },
      { title: "Czytaj", body: "Od teraz każdy nowy wywiad trafia do Ciebie sam." },
    ],
    previewTitle: "Tak wygląda wiadomość",
    previewKicker: "Nowy wywiad",
    previewCta: "Czytaj wywiad",
    latestTitle: "Ostatnio w newsletterze",
    latestAll: "Wszystkie wywiady",
    otherTitle: "Inne sposoby, by być na bieżąco",
    otherLead: "Wolisz inną platformę? Te same treści znajdziesz tutaj.",
    other: {
      linkedinNl: "Newsletter na LinkedIn",
      linkedin: "Jakub Janas na LinkedIn",
      tiktok: "Bruksela w 60 sekund — TikTok",
      instagram: "Instagram",
    },
    faqTitle: "Najczęstsze pytania",
    faq: [
      { q: "Ile to kosztuje?", a: "Nic. Newsletter jest bezpłatny." },
      { q: "Jak często przychodzą wiadomości?", a: "Tylko wtedy, gdy pojawia się nowy wywiad lub analiza — zwykle raz w tygodniu lub rzadziej. Nie wysyłamy nic poza tym." },
      { q: "Nie dostałem(-am) wiadomości potwierdzającej.", a: "Sprawdź folder ze spamem i oferty. Jeśli jej tam nie ma, zapisz się ponownie lub napisz do nas przez LinkedIn." },
      { q: "Jak się wypisać?", a: "Kliknij „Wypisz się” w stopce dowolnej wiadomości. Działa od razu." },
    ],
  },
  en: {
    path: "/en/newsletter/",
    meta: {
      title: "Newsletter — Janas Reports EU",
      description:
        "Every new interview and analysis from Brussels, straight to your inbox. No spam, no fixed schedule — only when there is something worth reading.",
    },
    crumbs: { home: "Home", here: "Newsletter" },
    kicker: "Newsletter",
    title: "Never miss an interview from Brussels",
    lead: "Leave your email and whenever a new interview or analysis goes live, you get it in one message: the title, a photo, a short summary and a link to the full conversation.",
    form: { title: "Subscribe for free", note: "No spam. Unsubscribe in one click." },
    consent:
      "By subscribing you agree to receive emails from Janas Reports EU. Your address is stored with MailerLite and used only to send the newsletter. You can unsubscribe at any time.",
    successTitle: "Done! Check your inbox and confirm your subscription.",
    getTitle: "What you get",
    get: [
      { title: "Every new interview", body: "An email goes out automatically as soon as an interview is published — there is nothing for you to check." },
      { title: "Only what is new", body: "No fixed schedule and no filler. One email = one interview or analysis." },
      { title: "In Polish or English", body: "Pick the language you want to read in. You can switch from the footer of any email." },
    ],
    stepsTitle: "How it works",
    steps: [
      { title: "Enter your email", body: "In the form above. It takes ten seconds." },
      { title: "Confirm", body: "We send one message with a confirmation link. Check your spam folder too." },
      { title: "Read", body: "From then on every new interview finds its way to you." },
    ],
    previewTitle: "What an email looks like",
    previewKicker: "New interview",
    previewCta: "Read the interview",
    latestTitle: "Recently in the newsletter",
    latestAll: "All interviews",
    otherTitle: "Other ways to stay in touch",
    otherLead: "Prefer another platform? The same stories are here too.",
    other: {
      linkedinNl: "LinkedIn newsletter",
      linkedin: "Jakub Janas on LinkedIn",
      tiktok: "Brussels in 60 seconds — TikTok",
      instagram: "Instagram",
    },
    faqTitle: "Frequently asked questions",
    faq: [
      { q: "How much does it cost?", a: "Nothing. The newsletter is free." },
      { q: "How often will I get emails?", a: "Only when a new interview or analysis is published — usually once a week or less. Nothing else is sent." },
      { q: "I did not get the confirmation email.", a: "Check your spam and promotions folders. If it is not there, subscribe again or message us on LinkedIn." },
      { q: "How do I unsubscribe?", a: "Click “Unsubscribe” in the footer of any email. It takes effect immediately." },
    ],
  },
} satisfies Record<Lang, unknown>;
