/** Languages a CV can be written in: headings, "Present", month names. */
export const CV_LANGUAGES = {
  en: "English",
  pl: "Polski",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  it: "Italiano",
  pt: "Português",
  nl: "Nederlands",
  uk: "Українська",
} as const;
export type CvLang = keyof typeof CV_LANGUAGES;

export type HeadingKey =
  | "summary" | "skills" | "experience" | "projects" | "education"
  | "achievements" | "languages" | "interests" | "contact";

interface Strings extends Record<HeadingKey, string> {
  present: string;
  native: string;
}

export const STRINGS: Record<CvLang, Strings> = {
  en: { summary: "Summary", skills: "Skills", experience: "Experience", projects: "Projects", education: "Education", achievements: "Achievements", languages: "Languages", interests: "Interests", contact: "Contact", present: "Present", native: "Native" },
  pl: { summary: "Podsumowanie", skills: "Umiejętności", experience: "Doświadczenie zawodowe", projects: "Projekty", education: "Wykształcenie", achievements: "Osiągnięcia", languages: "Języki", interests: "Zainteresowania", contact: "Kontakt", present: "obecnie", native: "Ojczysty" },
  de: { summary: "Profil", skills: "Kenntnisse", experience: "Berufserfahrung", projects: "Projekte", education: "Ausbildung", achievements: "Erfolge", languages: "Sprachen", interests: "Interessen", contact: "Kontakt", present: "heute", native: "Muttersprache" },
  fr: { summary: "Profil", skills: "Compétences", experience: "Expérience professionnelle", projects: "Projets", education: "Formation", achievements: "Réalisations", languages: "Langues", interests: "Centres d'intérêt", contact: "Contact", present: "aujourd'hui", native: "Langue maternelle" },
  es: { summary: "Perfil", skills: "Habilidades", experience: "Experiencia laboral", projects: "Proyectos", education: "Formación", achievements: "Logros", languages: "Idiomas", interests: "Intereses", contact: "Contacto", present: "actualidad", native: "Nativo" },
  it: { summary: "Profilo", skills: "Competenze", experience: "Esperienza professionale", projects: "Progetti", education: "Istruzione", achievements: "Risultati", languages: "Lingue", interests: "Interessi", contact: "Contatti", present: "oggi", native: "Madrelingua" },
  pt: { summary: "Resumo", skills: "Competências", experience: "Experiência profissional", projects: "Projetos", education: "Formação", achievements: "Conquistas", languages: "Idiomas", interests: "Interesses", contact: "Contato", present: "atual", native: "Nativo" },
  nl: { summary: "Profiel", skills: "Vaardigheden", experience: "Werkervaring", projects: "Projecten", education: "Opleiding", achievements: "Prestaties", languages: "Talen", interests: "Interesses", contact: "Contact", present: "heden", native: "Moedertaal" },
  uk: { summary: "Про себе", skills: "Навички", experience: "Досвід роботи", projects: "Проєкти", education: "Освіта", achievements: "Досягнення", languages: "Мови", interests: "Інтереси", contact: "Контакти", present: "дотепер", native: "Рідна" },
};

export function formatMonth(value: string, lang: CvLang) {
  if (!value) return "";
  const [y, m] = value.split("-");
  if (!m) return y;
  const month = new Intl.DateTimeFormat(lang, { month: "short" }).format(new Date(+y, +m - 1, 1));
  return `${month.replace(/\.$/, "")} ${y}`;
}
