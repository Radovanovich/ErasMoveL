/**
 * Avrupa Birliği'nin tüm 24 resmî dili + Türkçe ve Erasmus+ Program Ülkeleri (toplam 29 dil).
 * NOT: Marka logosu üzerindeki "ErasMoveL" ve "Erasmus, Move and Learn" metinleri hiçbir dilde çevrilmez.
 */

export type UiLocale =
  | "TR"
  | "EN"
  | "DE"
  | "FR"
  | "IT"
  | "ES"
  | "PT"
  | "NL"
  | "PL"
  | "EL"
  | "RO"
  | "BG"
  | "CS"
  | "SK"
  | "HU"
  | "SV"
  | "FI"
  | "DA"
  | "HR"
  | "SL"
  | "ET"
  | "LV"
  | "LT"
  | "GA"
  | "MT"
  | "NO"
  | "IS"
  | "SR"
  | "MK";

export interface LanguageOption {
  code: UiLocale;
  nativeName: string;
  countries: string;
}

export const EU_ERASMUS_LANGUAGES: LanguageOption[] = [
  { code: "TR", nativeName: "Türkçe", countries: "TR" },
  { code: "EN", nativeName: "English", countries: "IE/MT" },
  { code: "DE", nativeName: "Deutsch", countries: "DE/AT/LU" },
  { code: "FR", nativeName: "Français", countries: "FR/BE/LU" },
  { code: "IT", nativeName: "Italiano", countries: "IT" },
  { code: "ES", nativeName: "Español", countries: "ES" },
  { code: "PT", nativeName: "Português", countries: "PT" },
  { code: "NL", nativeName: "Nederlands", countries: "NL/BE" },
  { code: "PL", nativeName: "Polski", countries: "PL" },
  { code: "EL", nativeName: "Ελληνικά", countries: "GR/CY" },
  { code: "RO", nativeName: "Română", countries: "RO" },
  { code: "BG", nativeName: "Български", countries: "BG" },
  { code: "CS", nativeName: "Čeština", countries: "CZ" },
  { code: "SK", nativeName: "Slovenčina", countries: "SK" },
  { code: "HU", nativeName: "Magyar", countries: "HU" },
  { code: "SV", nativeName: "Svenska", countries: "SE/FI" },
  { code: "FI", nativeName: "Suomi", countries: "FI" },
  { code: "DA", nativeName: "Dansk", countries: "DK" },
  { code: "HR", nativeName: "Hrvatski", countries: "HR" },
  { code: "SL", nativeName: "Slovenščina", countries: "SI" },
  { code: "ET", nativeName: "Eesti", countries: "EE" },
  { code: "LV", nativeName: "Latviešu", countries: "LV" },
  { code: "LT", nativeName: "Lietuvių", countries: "LT" },
  { code: "GA", nativeName: "Gaeilge", countries: "IE" },
  { code: "MT", nativeName: "Malti", countries: "MT" },
  { code: "NO", nativeName: "Norsk", countries: "NO" },
  { code: "IS", nativeName: "Íslenska", countries: "IS" },
  { code: "SR", nativeName: "Srpski", countries: "RS" },
  { code: "MK", nativeName: "Македонски", countries: "MK" },
];

export interface UiStrings {
  // Header & Nav
  back: string;
  searchPlaceholder: string;
  languagesTitle: string;
  languagesCount: string;
  navStudio: string;
  navMap: string;
  navCoDev: string;
  navPartners: string;
  navLibrary: string;
  notifications: string;
  messages: string;
  help: string;
  coordinator: string;
  institutionProfile: string;
  accountPrivacy: string;
  legalTerms: string;
  helpGuide: string;
  backToLogin: string;
  footerDisclaimer: string;
  footerGuides: string;
  footerPrivacy: string;

  // Login Page
  loginTitle: string;
  googleLogin: string;
  googleSignup: string;
  orWithEmail: string;
  email: string;
  password: string;
  forgotPassword: string;
  signIn: string;
  noAccount: string;
  signUpLink: string;
  createAccountTitle: string;
  fullName: string;
  signUp: string;
  hasAccount: string;
  signInLink: string;
  resetTitle: string;
  sendResetLink: string;

  // Studio Workspace
  euPartnerMap: string;
  schoolsCount: string;
  clickPinHint: string;
  postAnnouncement: string;
  workspaceMenu: string;
  createWithAi: string;
  createManually: string;
  officialFormEditor: string;
  devArea: string;
  myProjects: string;
  myDrafts: string;
  sampleDrafts: string;
  mobilityCalendar: string;
  dynamicNews: string;
  liveBadge: string;
  extraToolsTitle: string;
  consistencyCheck: string;
  projectTitleLabel: string;
  step1ProjectType: string;
  step2TargetAge: string;
  step3ThemesByYear: string;
  changeTheme: string;
  addParticipant: string;
  participantList: string;
  participantPlaceholder: string;
  add: string;
  remove: string;
  generateWithAiBtn: string;
  myFriends: string;
  allFriends: string;
  myProjectGroups: string;
  moreProjectGroups: string;
  applicationCalendar: string;
  allFilter: string;
  prev: string;
  next: string;
}

const TR_STRINGS: UiStrings = {
  back: "Geri Dön",
  searchPlaceholder: "Proje, tema veya ortak ara...",
  languagesTitle: "AB & Erasmus+ Dilleri",
  languagesCount: "29 Dil",
  navStudio: "Proje Stüdyosu",
  navMap: "Avrupa Haritası",
  navCoDev: "Ortak Geliştirme",
  navPartners: "Kurum & Ağ",
  navLibrary: "Çağrı Kaynakları",
  notifications: "Bildirimler",
  messages: "Mesajlar",
  help: "Yardım",
  coordinator: "Koordinatör",
  institutionProfile: "Kurum Profili & Kurulum",
  accountPrivacy: "Hesap, Gizlilik & Veri",
  legalTerms: "Kullanım Koşulları & KVKK/GDPR",
  helpGuide: "Yardım, SSS & Rehber",
  backToLogin: "Giriş Ekranına Dön",
  footerDisclaimer:
    "Bağımsız Erasmus+ proje hazırlık ve ortaklık çalışma ortamıdır; Avrupa Komisyonu veya Ulusal Ajans adına resmî başvuru otoritesi değildir.",
  footerGuides: "Sürümlü Rehberler",
  footerPrivacy: "Gizlilik & Veri",

  loginTitle: "Giriş Yap",
  googleLogin: "Google ile Giriş Yap",
  googleSignup: "Google ile Üye Ol",
  orWithEmail: "veya e-posta ile",
  email: "E-posta",
  password: "Şifre",
  forgotPassword: "Şifremi unuttum",
  signIn: "Giriş Yap",
  noAccount: "Üye değil misiniz?",
  signUpLink: "Üye olun",
  createAccountTitle: "Yeni Hesap Oluştur",
  fullName: "Ad Soyad",
  signUp: "Üye Ol",
  hasAccount: "Zaten hesabınız var mı?",
  signInLink: "Giriş yapın",
  resetTitle: "Şifre Sıfırlama",
  sendResetLink: "Sıfırlama Bağlantısı Gönder",

  euPartnerMap: "Avrupa Birliği Ortak Haritası",
  schoolsCount: "6 Okul",
  clickPinHint: "Okul detayları için pine tıklayın",
  postAnnouncement: "Duyuru Ver",
  workspaceMenu: "Çalışma Alanı",
  createWithAi: "Yapay Zeka ile Proje Oluştur",
  createManually: "Projeyi Kendin Oluştur",
  officialFormEditor: "Resmî Başvuru Formu (10 Adım)",
  devArea: "Geliştirme Alanı",
  myProjects: "Projelerim",
  myDrafts: "Taslaklarım",
  sampleDrafts: "Örnek Taslaklar",
  mobilityCalendar: "Hareketlilik Takvimi",
  dynamicNews: "Dinamik Haber Akışı",
  liveBadge: "CANLI",
  extraToolsTitle: "Araçlar & Kısayollar",
  consistencyCheck: "Tutarlılık & Hazırlık",
  projectTitleLabel: "Proje Başlığı",
  step1ProjectType: "1. Erasmus+ Proje Şekli",
  step2TargetAge: "2. Hedef Yaş Aralığı",
  step3ThemesByYear: "3. Yıllara Göre Erasmus+ Temaları",
  changeTheme: "Temayı Değiştir",
  addParticipant: "Katılımcı Ekle",
  participantList: "Katılımcı Listesi",
  participantPlaceholder: "Katılımcı adı ve soyadı...",
  add: "Ekle",
  remove: "Kaldır",
  generateWithAiBtn: "Yapay Zeka ile Oluştur",
  myFriends: "Arkadaşlarım",
  allFriends: "Tüm Arkadaşlarım",
  myProjectGroups: "Proje Gruplarım",
  moreProjectGroups: "Daha Fazla Proje Grubuna Tıkla",
  applicationCalendar: "Başvuru Takvimi · 2027+",
  allFilter: "Tümü",
  prev: "Önceki",
  next: "Sonraki",
};

const EN_STRINGS: UiStrings = {
  back: "Back",
  searchPlaceholder: "Search project, theme or partner...",
  languagesTitle: "EU & Erasmus+ Languages",
  languagesCount: "29 Languages",
  navStudio: "Project Studio",
  navMap: "Europe Map",
  navCoDev: "Co-Development",
  navPartners: "Partners & Network",
  navLibrary: "Call Library",
  notifications: "Notifications",
  messages: "Messages",
  help: "Help",
  coordinator: "Coordinator",
  institutionProfile: "Institution Profile & Setup",
  accountPrivacy: "Account, Privacy & Data",
  legalTerms: "Terms & GDPR",
  helpGuide: "Help, FAQ & Guide",
  backToLogin: "Back to Sign In",
  footerDisclaimer:
    "Independent Erasmus+ project preparation and partnership workspace; not an official submission authority for the European Commission or National Agencies.",
  footerGuides: "Versioned Guides",
  footerPrivacy: "Privacy & Data",

  loginTitle: "Sign In",
  googleLogin: "Sign in with Google",
  googleSignup: "Sign up with Google",
  orWithEmail: "or with email",
  email: "Email",
  password: "Password",
  forgotPassword: "Forgot password",
  signIn: "Sign In",
  noAccount: "Don't have an account?",
  signUpLink: "Sign up",
  createAccountTitle: "Create Account",
  fullName: "Full Name",
  signUp: "Sign Up",
  hasAccount: "Already have an account?",
  signInLink: "Sign in",
  resetTitle: "Reset Password",
  sendResetLink: "Send Reset Link",

  euPartnerMap: "EU Partner Map",
  schoolsCount: "6 Schools",
  clickPinHint: "Click a pin for school details",
  postAnnouncement: "Post Announcement",
  workspaceMenu: "Workspace",
  createWithAi: "Create Project with AI",
  createManually: "Create Project Manually",
  officialFormEditor: "Official Application Form (10 Steps)",
  devArea: "Development Area",
  myProjects: "My Projects",
  myDrafts: "My Drafts",
  sampleDrafts: "Sample Drafts",
  mobilityCalendar: "Mobility Calendar",
  dynamicNews: "Dynamic News Feed",
  liveBadge: "LIVE",
  extraToolsTitle: "Tools & Shortcuts",
  consistencyCheck: "Consistency & Readiness",
  projectTitleLabel: "Project Title",
  step1ProjectType: "1. Erasmus+ Action Type",
  step2TargetAge: "2. Target Age Group",
  step3ThemesByYear: "3. Erasmus+ Themes by Year",
  changeTheme: "Change Theme",
  addParticipant: "Add Participant",
  participantList: "Participant List",
  participantPlaceholder: "Participant full name...",
  add: "Add",
  remove: "Remove",
  generateWithAiBtn: "Generate with AI",
  myFriends: "My Friends",
  allFriends: "All Friends",
  myProjectGroups: "My Project Groups",
  moreProjectGroups: "View More Project Groups",
  applicationCalendar: "Application Calendar · 2027+",
  allFilter: "All",
  prev: "Previous",
  next: "Next",
};

const LOCALE_OVERRIDES: Partial<Record<UiLocale, Partial<UiStrings>>> = {
  DE: {
    back: "Zurück",
    searchPlaceholder: "Projekt, Thema oder Partner suchen...",
    languagesTitle: "EU- & Erasmus+ Sprachen",
    navStudio: "Projektstudio",
    navMap: "Europakarte",
    navCoDev: "Mitentwicklung",
    navPartners: "Partner & Netz",
    navLibrary: "Aufruf-Bibliothek",
    loginTitle: "Anmelden",
    googleLogin: "Mit Google anmelden",
    googleSignup: "Mit Google registrieren",
    orWithEmail: "oder per E-Mail",
    email: "E-Mail",
    password: "Passwort",
    forgotPassword: "Passwort vergessen",
    signIn: "Anmelden",
    noAccount: "Noch kein Konto?",
    signUpLink: "Registrieren",
    createAccountTitle: "Konto erstellen",
    fullName: "Vollständiger Name",
    signUp: "Registrieren",
    hasAccount: "Bereits ein Konto?",
    signInLink: "Anmelden",
    resetTitle: "Passwort zurücksetzen",
    sendResetLink: "Link senden",
    euPartnerMap: "EU-Partnerkarte",
    postAnnouncement: "Ankündigung erstellen",
    workspaceMenu: "Arbeitsbereich",
    createWithAi: "Projekt mit KI erstellen",
    createManually: "Projekt manuell erstellen",
    devArea: "Entwicklungsbereich",
    myProjects: "Meine Projekte",
    myDrafts: "Meine Entwürfe",
    sampleDrafts: "Beispielentwürfe",
    mobilityCalendar: "Mobilitätskalender",
    dynamicNews: "Aktuelle Meldungen",
    projectTitleLabel: "Projekttitel",
    step1ProjectType: "1. Erasmus+ Projekttyp",
    step2TargetAge: "2. Zielaltersgruppe",
    step3ThemesByYear: "3. Erasmus+ Themen nach Jahr",
    addParticipant: "Teilnehmer hinzufügen",
    participantList: "Teilnehmerliste",
    add: "Hinzufügen",
    generateWithAiBtn: "Mit KI erstellen",
    myFriends: "Meine Kontakte",
    allFriends: "Alle Kontakte",
    myProjectGroups: "Meine Projektgruppen",
    applicationCalendar: "Bewerbungskalender · 2027+",
    allFilter: "Alle",
  },
  FR: {
    back: "Retour",
    searchPlaceholder: "Rechercher un projet, thème ou partenaire...",
    languagesTitle: "Langues UE & Erasmus+",
    navStudio: "Studio de Projet",
    navMap: "Carte d'Europe",
    navCoDev: "Co-développement",
    navPartners: "Partenaires & Réseau",
    navLibrary: "Ressources",
    loginTitle: "Connexion",
    googleLogin: "Continuer avec Google",
    googleSignup: "S'inscrire avec Google",
    orWithEmail: "ou par e-mail",
    email: "E-mail",
    password: "Mot de passe",
    forgotPassword: "Mot de passe oublié",
    signIn: "Se connecter",
    noAccount: "Pas encore de compte ?",
    signUpLink: "Créer un compte",
    createAccountTitle: "Créer un compte",
    fullName: "Nom complet",
    signUp: "S'inscrire",
    hasAccount: "Déjà un compte ?",
    signInLink: "Se connecter",
    resetTitle: "Réinitialiser le mot de passe",
    sendResetLink: "Envoyer le lien",
    euPartnerMap: "Carte des partenaires UE",
    postAnnouncement: "Publier une annonce",
    workspaceMenu: "Espace de travail",
    createWithAi: "Créer un projet avec l'IA",
    createManually: "Créer manuellement",
    devArea: "Espace de développement",
    myProjects: "Mes projets",
    myDrafts: "Mes brouillons",
    sampleDrafts: "Modèles",
    mobilityCalendar: "Calendrier de mobilité",
    dynamicNews: "Fil d'actualités",
    projectTitleLabel: "Titre du projet",
    step1ProjectType: "1. Type d'action Erasmus+",
    step2TargetAge: "2. Tranche d'âge cible",
    step3ThemesByYear: "3. Thèmes Erasmus+ par année",
    addParticipant: "Ajouter un participant",
    participantList: "Liste des participants",
    add: "Ajouter",
    generateWithAiBtn: "Générer avec l'IA",
    myFriends: "Mes contacts",
    allFriends: "Tous mes contacts",
    myProjectGroups: "Mes groupes de projet",
    applicationCalendar: "Calendrier de candidature · 2027+",
    allFilter: "Tous",
  },
  IT: {
    back: "Indietro",
    searchPlaceholder: "Cerca progetto, tema o partner...",
    languagesTitle: "Lingue UE & Erasmus+",
    navStudio: "Studio Progetti",
    navMap: "Mappa Europa",
    navCoDev: "Co-sviluppo",
    navPartners: "Partner & Rete",
    navLibrary: "Risorse Bandi",
    loginTitle: "Accedi",
    googleLogin: "Accedi con Google",
    orWithEmail: "oppure con email",
    email: "Email",
    password: "Password",
    forgotPassword: "Password dimenticata",
    signIn: "Accedi",
    noAccount: "Non hai un account?",
    signUpLink: "Registrati",
    euPartnerMap: "Mappa Partner UE",
    postAnnouncement: "Pubblica Annuncio",
    workspaceMenu: "Area di Lavoro",
    createWithAi: "Crea Progetto con IA",
    createManually: "Crea Manualmente",
    devArea: "Area Sviluppo",
    myProjects: "I Miei Progetti",
    myDrafts: "Le Mie Bozze",
    sampleDrafts: "Modelli di Esempio",
    projectTitleLabel: "Titolo del Progetto",
    step1ProjectType: "1. Azione Erasmus+",
    step2TargetAge: "2. Fascia d'età",
    step3ThemesByYear: "3. Temi Erasmus+ per anno",
    addParticipant: "Aggiungi Partecipante",
    generateWithAiBtn: "Genera con IA",
    myFriends: "I Miei Contatti",
    myProjectGroups: "I Miei Gruppi",
    applicationCalendar: "Calendario Bandi · 2027+",
    allFilter: "Tutti",
  },
  ES: {
    back: "Volver",
    searchPlaceholder: "Buscar proyecto, tema o socio...",
    languagesTitle: "Idiomas UE & Erasmus+",
    navStudio: "Estudio de Proyectos",
    navMap: "Mapa de Europa",
    navCoDev: "Co-desarrollo",
    navPartners: "Socios y Red",
    navLibrary: "Convocatorias",
    loginTitle: "Iniciar Sesión",
    googleLogin: "Iniciar sesión con Google",
    orWithEmail: "o con correo",
    email: "Correo electrónico",
    password: "Contraseña",
    forgotPassword: "He olvidado mi contraseña",
    signIn: "Entrar",
    noAccount: "¿No tienes cuenta?",
    signUpLink: "Regístrate",
    euPartnerMap: "Mapa de Socios UE",
    postAnnouncement: "Publicar Anuncio",
    workspaceMenu: "Espacio de Trabajo",
    createWithAi: "Crear Proyecto con IA",
    createManually: "Crear Manualmente",
    devArea: "Área de Desarrollo",
    myProjects: "Mis Proyectos",
    myDrafts: "Mis Borradores",
    sampleDrafts: "Plantillas",
    projectTitleLabel: "Título del Proyecto",
    step1ProjectType: "1. Acción Erasmus+",
    step2TargetAge: "2. Rango de Edad",
    step3ThemesByYear: "3. Temas Erasmus+ por Año",
    addParticipant: "Añadir Participante",
    generateWithAiBtn: "Generar con IA",
    myFriends: "Mis Contactos",
    myProjectGroups: "Mis Grupos de Proyecto",
    applicationCalendar: "Calendario · 2027+",
    allFilter: "Todos",
  },
  PT: {
    back: "Voltar",
    searchPlaceholder: "Pesquisar projeto, tema ou parceiro...",
    navStudio: "Estúdio de Projetos",
    navMap: "Mapa da Europa",
    loginTitle: "Entrar",
    googleLogin: "Entrar com Google",
    email: "E-mail",
    password: "Palavra-passe",
    forgotPassword: "Esqueci-me da palavra-passe",
    signIn: "Entrar",
    postAnnouncement: "Publicar Anúncio",
    createWithAi: "Criar Projeto com IA",
    generateWithAiBtn: "Gerar com IA",
    allFilter: "Todos",
  },
  NL: {
    back: "Terug",
    searchPlaceholder: "Zoek project, thema of partner...",
    navStudio: "Projectstudio",
    navMap: "Europakaart",
    loginTitle: "Inloggen",
    googleLogin: "Inloggen met Google",
    email: "E-mail",
    password: "Wachtwoord",
    forgotPassword: "Wachtwoord vergeten",
    signIn: "Inloggen",
    postAnnouncement: "Plaats aankondiging",
    createWithAi: "Project maken met AI",
    generateWithAiBtn: "Genereren met AI",
    allFilter: "Alle",
  },
  PL: {
    back: "Wstecz",
    searchPlaceholder: "Szukaj projektu, tematu lub partnera...",
    navStudio: "Studio Projektów",
    navMap: "Mapa Europy",
    loginTitle: "Zaloguj się",
    googleLogin: "Zaloguj się przez Google",
    email: "E-mail",
    password: "Hasło",
    forgotPassword: "Nie pamiętam hasła",
    signIn: "Zaloguj się",
    postAnnouncement: "Dodaj ogłoszenie",
    createWithAi: "Utwórz projekt z AI",
    generateWithAiBtn: "Generuj z AI",
    allFilter: "Wszystkie",
  },
  EL: {
    back: "Πίσω",
    searchPlaceholder: "Αναζήτηση έργου, θέματος ή εταίρου...",
    navStudio: "Στούντιο Έργων",
    navMap: "Χάρτης Ευρώπης",
    loginTitle: "Σύνδεση",
    googleLogin: "Σύνδεση με Google",
    email: "Email",
    password: "Κωδικός πρόσβασης",
    forgotPassword: "Ξέχασα τον κωδικό",
    signIn: "Σύνδεση",
    postAnnouncement: "Δημοσίευση Ανακοίνωσης",
    createWithAi: "Δημιουργία με AI",
    generateWithAiBtn: "Δημιουργία με AI",
    allFilter: "Όλα",
  },
  RO: {
    back: "Înapoi",
    searchPlaceholder: "Caută proiect, temă sau partener...",
    navStudio: "Studio Proiecte",
    navMap: "Harta Europei",
    loginTitle: "Autentificare",
    googleLogin: "Continuă cu Google",
    email: "Email",
    password: "Parolă",
    forgotPassword: "Am uitat parola",
    signIn: "Autentificare",
    postAnnouncement: "Publică anunț",
    createWithAi: "Creează proiect cu AI",
    generateWithAiBtn: "Generează cu AI",
    allFilter: "Toate",
  },
  BG: {
    back: "Назад",
    searchPlaceholder: "Търси проект, тема или партньор...",
    navStudio: "Проектно студио",
    navMap: "Карта на Европа",
    loginTitle: "Вход",
    googleLogin: "Вход с Google",
    email: "Имейл",
    password: "Парола",
    forgotPassword: "Забравена парола",
    signIn: "Вход",
    postAnnouncement: "Публикувай обява",
    createWithAi: "Създай проект с AI",
    generateWithAiBtn: "Генерирай с AI",
    allFilter: "Всички",
  },
  CS: {
    back: "Zpět",
    searchPlaceholder: "Hledat projekt, téma nebo partnera...",
    navStudio: "Projektové studio",
    navMap: "Mapa Evropy",
    loginTitle: "Přihlášení",
    googleLogin: "Přihlásit se přes Google",
    email: "E-mail",
    password: "Heslo",
    forgotPassword: "Zapomenuté heslo",
    signIn: "Přihlásit se",
    postAnnouncement: "Zveřejnit výzvu",
    createWithAi: "Vytvořit projekt s AI",
    generateWithAiBtn: "Generovat s AI",
    allFilter: "Vše",
  },
  SK: {
    back: "Späť",
    searchPlaceholder: "Hľadať projekt, tému alebo partnera...",
    navStudio: "Projektové štúdio",
    navMap: "Mapa Európy",
    loginTitle: "Prihlásenie",
    googleLogin: "Prihlásiť sa cez Google",
    email: "E-mail",
    password: "Heslo",
    forgotPassword: "Zabudnuté heslo",
    signIn: "Prihlásiť sa",
    postAnnouncement: "Pridať oznámenie",
    createWithAi: "Vytvoriť projekt s AI",
    generateWithAiBtn: "Generovať s AI",
    allFilter: "Všetko",
  },
  HU: {
    back: "Vissza",
    searchPlaceholder: "Projekt, téma vagy partner keresése...",
    navStudio: "Projektstúdió",
    navMap: "Európa térkép",
    loginTitle: "Bejelentkezés",
    googleLogin: "Bejelentkezés Google-lel",
    email: "E-mail",
    password: "Jelszó",
    forgotPassword: "Elfelejtett jelszó",
    signIn: "Bejelentkezés",
    postAnnouncement: "Felhívás közzététele",
    createWithAi: "Projekt létrehozása AI-val",
    generateWithAiBtn: "Generálás AI-val",
    allFilter: "Összes",
  },
  SV: {
    back: "Tillbaka",
    searchPlaceholder: "Sök projekt, tema eller partner...",
    navStudio: "Projektstudio",
    navMap: "Europakarta",
    loginTitle: "Logga in",
    googleLogin: "Logga in med Google",
    email: "E-post",
    password: "Lösenord",
    forgotPassword: "Glömt lösenord",
    signIn: "Logga in",
    postAnnouncement: "Skapa inlägg",
    createWithAi: "Skapa projekt med AI",
    generateWithAiBtn: "Generera med AI",
    allFilter: "Alla",
  },
  FI: {
    back: "Takaisin",
    searchPlaceholder: "Hae projektia, teemaa tai kumppania...",
    navStudio: "Projektistudio",
    navMap: "Euroopan kartta",
    loginTitle: "Kirjaudu sisään",
    googleLogin: "Kirjaudu Googlella",
    email: "Sähköposti",
    password: "Salasana",
    forgotPassword: "Unohditko salasanan",
    signIn: "Kirjaudu",
    postAnnouncement: "Julkaise ilmoitus",
    createWithAi: "Luo projekti tekoälyllä",
    generateWithAiBtn: "Luo tekoälyllä",
    allFilter: "Kaikki",
  },
  DA: {
    back: "Tilbage",
    searchPlaceholder: "Søg projekt, tema eller partner...",
    navStudio: "Projektstudie",
    navMap: "Europakort",
    loginTitle: "Log ind",
    googleLogin: "Log ind med Google",
    email: "E-mail",
    password: "Adgangskode",
    forgotPassword: "Glemt adgangskode",
    signIn: "Log ind",
    postAnnouncement: "Opret opslag",
    createWithAi: "Opret projekt med AI",
    generateWithAiBtn: "Generer med AI",
    allFilter: "Alle",
  },
  HR: {
    back: "Natrag",
    searchPlaceholder: "Pretraži projekt, temu ili partnera...",
    navStudio: "Projektni studio",
    navMap: "Karta Europe",
    loginTitle: "Prijava",
    googleLogin: "Prijava putem Googlea",
    email: "E-pošta",
    password: "Lozinka",
    forgotPassword: "Zaboravljena lozinka",
    signIn: "Prijavi se",
    postAnnouncement: "Objavi oglas",
    createWithAi: "Izradi projekt s AI",
    generateWithAiBtn: "Generiraj s AI",
    allFilter: "Sve",
  },
  SL: {
    back: "Nazaj",
    searchPlaceholder: "Išči projekt, temo ali partnerja...",
    navStudio: "Projektni studio",
    navMap: "Zemljevid Evrope",
    loginTitle: "Prijava",
    googleLogin: "Prijava z Googlom",
    email: "E-pošta",
    password: "Geslo",
    forgotPassword: "Pozabljeno geslo",
    signIn: "Prijava",
    postAnnouncement: "Objavi oglas",
    createWithAi: "Ustvari projekt z AI",
    generateWithAiBtn: "Ustvari z AI",
    allFilter: "Vse",
  },
  ET: {
    back: "Tagasi",
    searchPlaceholder: "Otsi projekti, teemat või partnerit...",
    navStudio: "Projektistuudio",
    navMap: "Euroopa kaart",
    loginTitle: "Logi sisse",
    googleLogin: "Logi sisse Google'iga",
    email: "E-post",
    password: "Parool",
    forgotPassword: "Unustasid parooli",
    signIn: "Logi sisse",
    postAnnouncement: "Lisa kuulutus",
    createWithAi: "Loo projekt AI-ga",
    generateWithAiBtn: "Genereeri AI-ga",
    allFilter: "Kõik",
  },
  LV: {
    back: "Atpakaļ",
    searchPlaceholder: "Meklēt projektu, tēmu vai partneri...",
    navStudio: "Projektu studija",
    navMap: "Eiropas karte",
    loginTitle: "Pieslēgties",
    googleLogin: "Pieslēgties ar Google",
    email: "E-pasts",
    password: "Parole",
    forgotPassword: "Aizmirsu paroli",
    signIn: "Pieslēgties",
    postAnnouncement: "Publicēt sludinājumu",
    createWithAi: "Izveidot projektu ar AI",
    generateWithAiBtn: "Ģenerēt ar AI",
    allFilter: "Visi",
  },
  LT: {
    back: "Atgal",
    searchPlaceholder: "Ieškoti projekto, temos ar partnerio...",
    navStudio: "Projektų studija",
    navMap: "Europos žemėlapis",
    loginTitle: "Prisijungti",
    googleLogin: "Prisijungti su Google",
    email: "El. paštas",
    password: "Slaptažodis",
    forgotPassword: "Pamiršau slaptažodį",
    signIn: "Prisijungti",
    postAnnouncement: "Paskelbti skelbimą",
    createWithAi: "Kurti projektą su AI",
    generateWithAiBtn: "Generuoti su AI",
    allFilter: "Visi",
  },
  GA: {
    back: "Ar ais",
    searchPlaceholder: "Cuardaigh tionscadal, téama nó comhpháirtí...",
    navStudio: "Stiúideo Tionscadail",
    navMap: "Léarscáil na hEorpa",
    loginTitle: "Sínigh isteach",
    googleLogin: "Sínigh isteach le Google",
    email: "Ríomhphost",
    password: "Pasfhocal",
    forgotPassword: "Pasfhocal dearmadta",
    signIn: "Sínigh isteach",
    postAnnouncement: "Foilsigh Fógra",
    createWithAi: "Cruthaigh Tionscadal le hAI",
    generateWithAiBtn: "Gin le hAI",
    allFilter: "Uile",
  },
  MT: {
    back: "Lura",
    searchPlaceholder: "Fittex proġett, tema jew sieħeb...",
    navStudio: "Studjo tal-Proġetti",
    navMap: "Mappa tal-Ewropa",
    loginTitle: "Idħol",
    googleLogin: "Idħol b'Google",
    email: "Imejl",
    password: "Password",
    forgotPassword: "Insejt il-password",
    signIn: "Idħol",
    postAnnouncement: "Ippubblika Avviż",
    createWithAi: "Oħloq Proġett bl-AI",
    generateWithAiBtn: "Iġġenera bl-AI",
    allFilter: "Kollha",
  },
  NO: {
    back: "Tilbake",
    searchPlaceholder: "Søk prosjekt, tema eller partner...",
    navStudio: "Prosjektstudio",
    navMap: "Europakart",
    loginTitle: "Logg inn",
    googleLogin: "Logg inn med Google",
    email: "E-post",
    password: "Passord",
    forgotPassword: "Glemt passord",
    signIn: "Logg inn",
    postAnnouncement: "Publiser kunngjøring",
    createWithAi: "Opprett prosjekt med AI",
    generateWithAiBtn: "Generer med AI",
    allFilter: "Alle",
  },
  IS: {
    back: "Til baka",
    searchPlaceholder: "Leita að verkefni, þema eða samstarfsaðila...",
    navStudio: "Verkefnastofa",
    navMap: "Evrópukort",
    loginTitle: "Innskráning",
    googleLogin: "Skrá inn með Google",
    email: "Netfang",
    password: "Lykilorð",
    forgotPassword: "Gleymt lykilorð",
    signIn: "Skrá inn",
    postAnnouncement: "Birta tilkynningu",
    createWithAi: "Búa til verkefni með AI",
    generateWithAiBtn: "Búa til með AI",
    allFilter: "Allt",
  },
  SR: {
    back: "Назад",
    searchPlaceholder: "Претражи пројекат, тему или партнера...",
    navStudio: "Пројектни студио",
    navMap: "Мапа Европе",
    loginTitle: "Пријава",
    googleLogin: "Пријава преко Google-а",
    email: "Имејл",
    password: "Лозинка",
    forgotPassword: "Заборављена лозинка",
    signIn: "Пријави се",
    postAnnouncement: "Објави оглас",
    createWithAi: "Креирај пројекат уз AI",
    generateWithAiBtn: "Генериши уз AI",
    allFilter: "Све",
  },
  MK: {
    back: "Назад",
    searchPlaceholder: "Пребарај проект, тема или партнер...",
    navStudio: "Проектно студио",
    navMap: "Мапа на Европа",
    loginTitle: "Најава",
    googleLogin: "Најава со Google",
    email: "Е-пошта",
    password: "Лозинка",
    forgotPassword: "Заборавена лозинка",
    signIn: "Најави се",
    postAnnouncement: "Објави оглас",
    createWithAi: "Креирај проект со AI",
    generateWithAiBtn: "Генерирај со AI",
    allFilter: "Сите",
  },
};

export function getUiStrings(locale: UiLocale): UiStrings {
  if (locale === "TR") return TR_STRINGS;
  if (locale === "EN") return EN_STRINGS;
  return {
    ...EN_STRINGS,
    ...(LOCALE_OVERRIDES[locale] || {}),
  };
}
