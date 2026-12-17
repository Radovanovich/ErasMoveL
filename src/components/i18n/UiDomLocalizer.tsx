"use client";

import { useEffect, useRef } from "react";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { LOCALE_BCP47, UiLocale } from "@/lib/i18n/translations";

const CACHE_PREFIX = "erasmovel_ui_tr_cache_v1_";
const TURKISH_CHAR_OR_WORD_RE =
  /[çğıöşüÇĞİÖŞÜ]|\b(Proje|Ortak|Başvuru|Bütçe|Takvim|Adım|Ekle|Kapat|Kaydet|Düzenle|Örnek|Harita|Kurum|Görev|Sürüm|Yorum|Hedef|Ülke|Hareketlilik|Duyuru|Taslak|Kapsayıcılık|Yaygınlaştırma|Sürdürülebilirlik|Önceki|Sonraki)\b/;

function isSkippableElement(el: Element | null): boolean {
  if (!el) return true;
  if (el.closest('[translate="no"]')) return true;
  const tag = el.tagName;
  return (
    tag === "SCRIPT" ||
    tag === "STYLE" ||
    tag === "NOSCRIPT" ||
    tag === "CODE" ||
    tag === "PRE" ||
    tag === "TEXTAREA"
  );
}

function shouldTranslateText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 2 || trimmed.length > 320) return false;
  if (/^[\d\s.,:%+\-–—€$/()·]+$/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  return TURKISH_CHAR_OR_WORD_RE.test(trimmed);
}

function readLocaleCache(locale: UiLocale): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${locale}`);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeLocaleCache(locale: UiLocale, map: Record<string, string>) {
  if (typeof window === "undefined") return;
  try {
    const entries = Object.entries(map).slice(-400);
    window.localStorage.setItem(
      `${CACHE_PREFIX}${locale}`,
      JSON.stringify(Object.fromEntries(entries))
    );
  } catch {
    // Depolama doluysa sessizce devam et
  }
}

export function UiDomLocalizer() {
  const { locale } = useErasMoveL();
  const originalTextMapRef = useRef(new WeakMap<Text, string>());
  const cacheRef = useRef<Partial<Record<UiLocale, Record<string, string>>>>({});
  const inFlightRef = useRef(new Set<string>());
  const isApplyingRef = useRef(false);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = LOCALE_BCP47[locale] || "en";
  }, [locale]);

  useEffect(() => {
    if (typeof document === "undefined") return;

    const getCache = (loc: UiLocale): Record<string, string> => {
      if (!cacheRef.current[loc]) {
        cacheRef.current[loc] = readLocaleCache(loc);
      }
      return cacheRef.current[loc]!;
    };

    const restoreAllToOriginal = () => {
      isApplyingRef.current = true;
      try {
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT
        );
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const textNode = node as Text;
          const orig = originalTextMapRef.current.get(textNode);
          if (orig !== undefined && textNode.nodeValue !== orig) {
            textNode.nodeValue = orig;
          }
        }
        document
          .querySelectorAll<HTMLElement>(
            "[data-orig-placeholder], [data-orig-aria-label], [data-orig-title]"
          )
          .forEach((el) => {
            const p = el.getAttribute("data-orig-placeholder");
            if (p !== null && el.getAttribute("placeholder") !== p) {
              el.setAttribute("placeholder", p);
            }
            const a = el.getAttribute("data-orig-aria-label");
            if (a !== null && el.getAttribute("aria-label") !== a) {
              el.setAttribute("aria-label", a);
            }
            const ti = el.getAttribute("data-orig-title");
            if (ti !== null && el.getAttribute("title") !== ti) {
              el.setAttribute("title", ti);
            }
          });
      } finally {
        isApplyingRef.current = false;
      }
    };

    if (locale === "TR") {
      restoreAllToOriginal();
      return;
    }

    let flushTimer: ReturnType<typeof setTimeout> | null = null;
    const pendingStrings = new Set<string>();

    const scanAndApply = () => {
      if (isApplyingRef.current) return;
      isApplyingRef.current = true;
      const cache = getCache(locale);

      try {
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT
        );
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const textNode = node as Text;
          const parentEl = textNode.parentElement;
          if (isSkippableElement(parentEl)) continue;

          const current = textNode.nodeValue ?? "";
          let orig = originalTextMapRef.current.get(textNode);

          if (orig === undefined) {
            if (!shouldTranslateText(current)) continue;
            orig = current;
            originalTextMapRef.current.set(textNode, orig);
          }

          const trimmed = orig.trim();
          const translated = cache[trimmed];
          if (translated) {
            const leading = orig.match(/^\s*/)?.[0] ?? "";
            const trailing = orig.match(/\s*$/)?.[0] ?? "";
            const nextVal = `${leading}${translated}${trailing}`;
            if (textNode.nodeValue !== nextVal) {
              textNode.nodeValue = nextVal;
            }
          } else if (
            shouldTranslateText(trimmed) &&
            !inFlightRef.current.has(`${locale}::${trimmed}`)
          ) {
            pendingStrings.add(trimmed);
          }
        }

        // placeholder, aria-label ve title niteliklerini de yerelleştir
        document
          .querySelectorAll<HTMLElement>(
            "input[placeholder], textarea[placeholder], [aria-label], [title]"
          )
          .forEach((el) => {
            if (el.closest('[translate="no"]')) return;
            (["placeholder", "aria-label", "title"] as const).forEach((attr) => {
              const curr = el.getAttribute(attr);
              if (!curr) return;
              const origAttrName = `data-orig-${attr}`;
              let origVal = el.getAttribute(origAttrName);
              if (origVal === null) {
                if (!shouldTranslateText(curr)) return;
                origVal = curr;
                el.setAttribute(origAttrName, origVal);
              }
              const trimmed = origVal.trim();
              const tr = cache[trimmed];
              if (tr && el.getAttribute(attr) !== tr) {
                el.setAttribute(attr, tr);
              } else if (
                !tr &&
                shouldTranslateText(trimmed) &&
                !inFlightRef.current.has(`${locale}::${trimmed}`)
              ) {
                pendingStrings.add(trimmed);
              }
            });
          });
      } finally {
        isApplyingRef.current = false;
      }

      if (pendingStrings.size > 0 && !flushTimer) {
        flushTimer = setTimeout(async () => {
          flushTimer = null;
          const batch = Array.from(pendingStrings).slice(0, 80);
          pendingStrings.clear();
          batch.forEach((s) => inFlightRef.current.add(`${locale}::${s}`));

          try {
            const res = await fetch("/api/i18n/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ targetLocale: locale, texts: batch }),
            });
            if (res.ok) {
              const data = (await res.json()) as {
                translations?: Record<string, string>;
              };
              if (data.translations) {
                const updated = {
                  ...getCache(locale),
                  ...data.translations,
                };
                cacheRef.current[locale] = updated;
                writeLocaleCache(locale, updated);
                scanAndApply();
              }
            }
          } catch {
            // Çevrimdışıysa sözlük verisiyle devam et
          }
        }, 120);
      }
    };

    scanAndApply();

    const observer = new MutationObserver(() => {
      if (!isApplyingRef.current) {
        scanAndApply();
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      if (flushTimer) clearTimeout(flushTimer);
    };
  }, [locale]);

  return null;
}
