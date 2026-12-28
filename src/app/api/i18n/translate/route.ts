import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Schema, Type } from "@google/genai";
import { LOCALE_BCP47, UiLocale } from "@/lib/i18n/translations";
import { generateContentWithFallback } from "@/lib/ai/gemini-model";

interface TranslateRequestBody {
  targetLocale: UiLocale;
  texts: string[];
}

const VALID_LOCALES = new Set<string>(Object.keys(LOCALE_BCP47));

const MAX_MEMORY_CACHE_SIZE = 2000;
const MAX_STRING_LENGTH = 500;

const MEMORY_CACHE = new Map<string, string>();

function setMemoryCache(key: string, value: string) {
  if (MEMORY_CACHE.has(key)) {
    MEMORY_CACHE.delete(key);
  } else if (MEMORY_CACHE.size >= MAX_MEMORY_CACHE_SIZE) {
    const oldestKey = MEMORY_CACHE.keys().next().value;
    if (oldestKey !== undefined) {
      MEMORY_CACHE.delete(oldestKey);
    }
  }
  MEMORY_CACHE.set(key, value);
}

/**
 * Gemini API kotası bulunmadığında sık kullanılan Erasmus+ form ve yan sayfa başlıkları
 * için hızlı çok dilli sözlük yedeği.
 */
const STATIC_GLOSSARY: Record<string, Partial<Record<UiLocale, string>>> = {
  "Okul Eğitimi Hareketliliği": {
    EN: "School Education Mobility",
    DE: "Mobilität in der Schulbildung",
    FR: "Mobilité dans l'enseignement scolaire",
    IT: "Mobilità nell'istruzione scolastica",
    ES: "Movilidad en educación escolar",
    PL: "Mobilność w edukacji szkolnej",
  },
  "Öğrenci grup ve öğretmen işbaşı gözlem": {
    EN: "Learner group mobility & staff job shadowing",
    DE: "Schülergruppen- & Hospitationsmobilität",
    FR: "Mobilité de groupe d'élèves et observation",
    IT: "Mobilità di gruppo e job shadowing docenti",
    ES: "Movilidad de grupo y observación docente",
    PL: "Mobilność grup uczniów i job shadowing",
  },
  "Küçük Ölçekli Ortaklık": {
    EN: "Small-Scale Partnership",
    DE: "Kleinere Partnerschaften",
    FR: "Partenariats à petite échelle",
    IT: "Partenariati su piccola scala",
    ES: "Asociaciones a pequeña escala",
    PL: "Partnerstwa na małą skalę",
  },
  "Gençlik ve yerel STK işbirlikleri": {
    EN: "Youth and local NGO collaborations",
    DE: "Jugend- und lokale NGO-Kooperationen",
    FR: "Coopérations jeunesse et ONG locales",
    IT: "Collaborazioni gioventù e ONG locali",
    ES: "Cooperación juvenil y ONG locales",
    PL: "Współpraca młodzieży i lokalnych NGO",
  },
  "İşbirliği Ortaklıkları": {
    EN: "Cooperation Partnerships",
    DE: "Kooperationspartnerschaften",
    FR: "Partenariats de coopération",
    IT: "Partenariati di cooperazione",
    ES: "Asociaciones de cooperación",
    PL: "Partnerstwa współpracy",
  },
  "Çok uluslu yenilikçi eğitim çıktıları": {
    EN: "Transnational innovative educational outputs",
    DE: "Transnationale innovative Bildungsergebnisse",
    FR: "Résultats éducatifs innovants transnationaux",
    IT: "Risultati educativi innovativi transnazionali",
    ES: "Resultados educativos innovadores transnacionales",
    PL: "Międzynarodowe innowacyjne rezultaty edukacyjne",
  },
  "Mesleki Eğitim Stajı": {
    EN: "Vocational Education & Training Mobility",
    DE: "Berufsbildungsmobilität & Praktika",
    FR: "Mobilité de l'enseignement professionnel",
    IT: "Mobilità nella formazione professionale",
    ES: "Movilidad de formación profesional",
    PL: "Mobilność w kształceniu zawodowym",
  },
  "Meslek lisesi öğrenci ve usta öğreticiler": {
    EN: "VET learners and vocational trainers",
    DE: "Berufsschüler und Ausbilder",
    FR: "Apprenants EFP et formateurs",
    IT: "Studenti IFP e formatori",
    ES: "Estudiantes de FP y formadores",
    PL: "Uczniowie szkół zawodowych i instruktorzy",
  },
  "11–14 Yaş": { EN: "Ages 11–14", DE: "11–14 Jahre", FR: "11–14 ans", IT: "11–14 anni", ES: "11–14 años", PL: "11–14 lat" },
  "15–18 Yaş": { EN: "Ages 15–18", DE: "15–18 Jahre", FR: "15–18 ans", IT: "15–18 anni", ES: "15–18 años", PL: "15–18 lat" },
  "19–25 Yaş": { EN: "Ages 19–25", DE: "19–25 Jahre", FR: "19–25 ans", IT: "19–25 anni", ES: "19–25 años", PL: "19–25 lat" },
  "Yetişkin / Personel": { EN: "Adult / Staff", DE: "Erwachsene / Personal", FR: "Adultes / Personnel", IT: "Adulti / Personale", ES: "Adultos / Personal", PL: "Dorośli / Kadra" },
  "Yeşil Dönüşüm & İklim": {
    EN: "Green Transition & Climate",
    DE: "Grüner Wandel & Klima",
    FR: "Transition verte & Climat",
    IT: "Transizione verde & Clima",
    ES: "Transición verde y Clima",
    PL: "Zielona transformacja i Klimat",
  },
  "Sıfır atık, yeşil seyahat ve sürdürülebilirlik": {
    EN: "Zero waste, green travel & sustainability",
    DE: "Zero Waste, grünes Reisen & Nachhaltigkeit",
    FR: "Zéro déchet, voyages verts & durabilité",
    IT: "Rifiuti zero, viaggi verdi e sostenibilità",
    ES: "Cero residuos, viajes verdes y sostenibilidad",
    PL: "Zero odpadów, zielone podróże i zrównoważony rozwój",
  },
  "Dijital Dönüşüm": {
    EN: "Digital Transformation",
    DE: "Digitale Transformation",
    FR: "Transformation numérique",
    IT: "Trasformazione digitale",
    ES: "Transformación digital",
    PL: "Transformacja cyfrowa",
  },
  "Kapsayıcılık & Eşitlik": {
    EN: "Inclusion & Equality",
    DE: "Inklusion & Gleichstellung",
    FR: "Inclusion & Égalité",
    IT: "Inclusione e Uguaglianza",
    ES: "Inclusión e Igualdad",
    PL: "Włączenie i Równość",
  },
  "Avrupa Ortak Arama Haritası": {
    EN: "European Partner Search Map",
    DE: "Europäische Partnersuche-Karte",
    FR: "Carte européenne de recherche de partenaires",
    IT: "Mappa europea ricerca partner",
    ES: "Mapa europeo de búsqueda de socios",
    PL: "Europejska mapa wyszukiwania partnerów",
  },
  "Kurum & Ortaklık Ağı": {
    EN: "Institutions & Partnership Network",
    DE: "Einrichtungen & Partnernetzwerk",
    FR: "Établissements & Réseau de partenaires",
    IT: "Istituti e Rete di Partenariato",
    ES: "Instituciones y Red de Socios",
    PL: "Instytucje i Sieć Partnerów",
  },
  "1. Çağrı ve Proje Bilgileri": {
    EN: "1. Context & Project Identity",
    DE: "1. Kontext & Projektdaten",
    FR: "1. Contexte et identité du projet",
    IT: "1. Contesto e Identità del Progetto",
    ES: "1. Contexto e Identidad del Proyecto",
    PL: "1. Kontekst i Dane Projektu",
  },
  "2. İhtiyaç Analizi ve Hedef Gruplar": {
    EN: "2. Needs Analysis & Target Groups",
    DE: "2. Bedarfsanalyse & Zielgruppen",
    FR: "2. Analyse des besoins & Groupes cibles",
    IT: "2. Analisi dei Bisogni e Gruppi Target",
    ES: "2. Análisis de Necesidades y Grupos",
    PL: "2. Analiza Potrzeb i Grupy Docelowe",
  },
  "3. Uygunluk, Öncelikler ve Avrupa Katma Değeri": {
    EN: "3. Relevance, Priorities & EU Value",
    DE: "3. Relevanz, Prioritäten & EU-Mehrwert",
    FR: "3. Pertinence, Priorités & Valeur UE",
    IT: "3. Pertinenza, Priorità e Valore UE",
    ES: "3. Pertinencia, Prioridades y Valor UE",
    PL: "3. Adekwatność, Priorytety i Wartość UE",
  },
  "4. Proje Özeti ve SMART Amaçlar": {
    EN: "4. Project Summary & SMART Objectives",
    DE: "4. Zusammenfassung & SMART-Ziele",
    FR: "4. Résumé & Objectifs SMART",
    IT: "4. Sintesi e Obiettivi SMART",
    ES: "4. Resumen y Objetivos SMART",
    PL: "4. Podsumowanie i Cele SMART",
  },
  "5. Ortaklık ve Görev Dağılımı": {
    EN: "5. Participating Organisations & Roles",
    DE: "5. Partnerschaft & Aufgabenverteilung",
    FR: "5. Organisations participantes & Rôles",
    IT: "5. Organizzazioni Partecipanti e Ruoli",
    ES: "5. Organizaciones y Reparto de Tareas",
    PL: "5. Organizacje Partnerskie i Zadania",
  },
  "6. Hareketlilik Faaliyetleri (FA)": {
    EN: "6. Mobility Activities",
    DE: "6. Mobilitätsaktivitäten",
    FR: "6. Activités de mobilité",
    IT: "6. Attività di Mobilità",
    ES: "6. Actividades de Movilidad",
    PL: "6. Działania Mobilności",
  },
  "6. İş Paketleri (Work Packages)": {
    EN: "6. Work Packages",
    DE: "6. Arbeitspakete (Work Packages)",
    FR: "6. Lots de travail (Work Packages)",
    IT: "6. Pacchetti di Lavoro (Work Packages)",
    ES: "6. Paquetes de Trabajo (Work Packages)",
    PL: "6. Pakiety Robocze (Work Packages)",
  },
  "7. Bütçe ve Hareketlilik": {
    EN: "7. Budget Summary & Mobility",
    DE: "7. Budget & Mobilität",
    FR: "7. Budget et Mobilité",
    IT: "7. Budget e Mobilità",
    ES: "7. Presupuesto y Movilidad",
    PL: "7. Budżet i Mobilność",
  },
  "8. Etki, Değerlendirme ve Yaygınlaştırma": {
    EN: "8. Impact, Evaluation & Dissemination",
    DE: "8. Wirkung, Bewertung & Verbreitung",
    FR: "8. Impact, Évaluation & Diffusion",
    IT: "8. Impatto, Valutazione e Diffusione",
    ES: "8. Impacto, Evaluación y Difusión",
    PL: "8. Wpływ, Ewaluacja i Upowszechnianie",
  },
  "9. Risk, Güvenlik ve Kapsayıcılık": {
    EN: "9. Quality Standards, Risk & Safeguarding",
    DE: "9. Qualitätsstandards, Risiko & Schutz",
    FR: "9. Normes de qualité, Risques & Sécurité",
    IT: "9. Standard di Qualità, Rischi e Tutela",
    ES: "9. Estándares de Calidad, Riesgos y Seguridad",
    PL: "9. Standardy Jakości, Ryzyko i Ochrona",
  },
  "10. Kontrol, Birleştirme ve Başvuruya Hazırlık": {
    EN: "10. Checklist, Annexes & Readiness",
    DE: "10. Checkliste, Anhänge & Einreichung",
    FR: "10. Liste de contrôle, Annexes & Préparation",
    IT: "10. Checklist, Allegati e Preparazione",
    ES: "10. Lista de verificación, Anexos y Envío",
    PL: "10. Lista kontrolna, Załączniki i Gotowość",
  },
};

export async function POST(req: NextRequest) {
  let body: TranslateRequestBody;
  try {
    body = (await req.json()) as TranslateRequestBody;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    const targetLocale = body?.targetLocale;
    if (!targetLocale || !VALID_LOCALES.has(targetLocale)) {
      return NextResponse.json({ error: "INVALID_LOCALE" }, { status: 400 });
    }

    const inputTexts = Array.isArray(body.texts)
      ? body.texts
          .filter(
            (t): t is string =>
              typeof t === "string" && t.length <= MAX_STRING_LENGTH
          )
          .slice(0, 120)
      : [];

    if (targetLocale === "TR" || inputTexts.length === 0) {
      const passthrough: Record<string, string> = {};
      for (const t of inputTexts) passthrough[t] = t;
      return NextResponse.json({ translations: passthrough });
    }

    const result: Record<string, string> = {};
    const pending: string[] = [];

    for (const raw of inputTexts) {
      const key = `${targetLocale}::${raw}`;
      const memHit = MEMORY_CACHE.get(key);
      if (memHit) {
        result[raw] = memHit;
        continue;
      }
      const glossaryHit = STATIC_GLOSSARY[raw.trim()]?.[targetLocale];
      if (glossaryHit) {
        setMemoryCache(key, glossaryHit);
        result[raw] = glossaryHit;
        continue;
      }
      if (!pending.includes(raw)) {
        pending.push(raw);
      }
    }

    let partial = false;
    const apiKey = process.env.GEMINI_API_KEY;
    if (pending.length > 0 && apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const bcp47 = LOCALE_BCP47[targetLocale];
        const schema: Schema = {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["items"],
        };

        const { response } = await generateContentWithFallback(
          ai,
          {
            contents: `Translate the following ${pending.length} Erasmus+ web application UI strings from Turkish into language locale "${bcp47}" (${targetLocale}).
RULES:
1. Return an array "items" with the EXACT same length (${pending.length}) and order as the input array.
2. Keep brand tokens untouched: "ErasMoveL", "Erasmus+", "KA122-SCH", "KA121-VET", "KA210-SCH", "KA210-YOU", "KA220-SCH", "OID", "EUR", "Europass", "ESEP".
3. Keep numbers, percentages, and punctuation accurate and natural for the UI.

INPUT_ARRAY:
${JSON.stringify(pending)}`,
            config: {
              responseMimeType: "application/json",
              responseSchema: schema,
              temperature: 0.1,
            },
          },
          "lite"
        );

        const parsed = JSON.parse(response.text || "{}") as { items?: string[] };
        if (Array.isArray(parsed.items) && parsed.items.length === pending.length) {
          pending.forEach((orig, idx) => {
            const tr = parsed.items?.[idx];
            if (typeof tr === "string" && tr.trim()) {
              const clean = tr.trim();
              setMemoryCache(`${targetLocale}::${orig}`, clean);
              result[orig] = clean;
            } else {
              partial = true;
            }
          });
        } else {
          partial = true;
        }
      } catch {
        partial = true;
      }
    } else if (pending.length > 0) {
      partial = true;
    }

    return NextResponse.json(
      partial ? { translations: result, partial: true } : { translations: result }
    );
  } catch {
    return NextResponse.json({ translations: {}, partial: true }, { status: 200 });
  }
}
