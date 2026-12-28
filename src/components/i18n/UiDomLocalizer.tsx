"use client";

import { useEffect, useRef } from "react";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import {
  getUiStrings,
  LOCALE_BCP47,
  UiLocale,
} from "@/lib/i18n/translations";

const CACHE_PREFIX = "erasmovel_ui_tr_cache_v2_";

// Yalnızca Türkçeye özgü harfler (Almanca/Fransızca/İsveççe/Macarca vb. dillerdeki ö/ü/ç ile karışmaz)
const UNIQUELY_TURKISH_CHAR_RE = /[ğĞıİşŞ]/;

// Başka Avrupa dillerine ait karakterler varsa bu metin Türkçe kaynak değildir
const NON_TURKISH_SCRIPT_OR_DIACRITIC_RE =
  /[äÄßéèêëàâÂîÎïôûùñáíóúýčďěňřšťžůłńśźżąćęőűåæøăĂșȘțȚċĊġĠħĦżŻα-ωΑ-ΩΆ-Ώά-ώа-яА-ЯђЂјЈљЉњЊћЋџЏѓЃѕЅќЌ]/;

// Sık kullanılan Türkçe arayüz kelimeleri (ö/ü/ç veya ASCII içerenler dahil)
const TURKISH_UI_WORD_RE =
  /(?:^|[^\p{L}\p{N}_])(Proje|Projeler|Projelerim|Ortak|Ortaklar|Ortaklık|Başvuru|Bütçe|Takvim|Adım|Ekle|Kapat|Kaydet|Düzenle|Örnek|Örnekler|Harita|Kurum|Görev|Sürüm|Yorum|Hedef|Ülke|Hareketlilik|Duyuru|Taslak|Taslaklar|Kapsayıcılık|Yaygınlaştırma|Sürdürülebilirlik|Önceki|Sonraki|Bölüm|Özet|Çıkış|Üye|Çözüm|Öncelik|Dönüşüm|Ölçekli|Tümü|Ücretsiz|Bölge|Yöntem|Görüntüle|Oluştur|Gönder|Güncelle|Dönem|Süre|Süreci|Çevrimiçi|Yönetim|Güvenlik|Kültür|Eğitim|Gençlik|Seçenek|Seç|İptal|Devam|Tamam|Hata|Uyarı|Bilgi|Tarih|Saat|Gün|Ay|Yıl|Dil|Hesap|Profil|Ayarlar|Yardım|Destek|Konu|Fikir|Liste|Okul|Öğrenci|Öğretmen|Koordinatör|Üret|İncele|Kontrol|Belgeler|Ekler|Rapor|İndir|Kopyala|Sil|Yeni|Aktif|Hazır|Bekliyor|İletişim|Soru|Cevap|Mesleki|Yaş|Tema|Temayı|Katılımcı|Katılımcılar|Yapay|Zeka|Geliştirme|Alanı|Arkadaşlarım|Gruplarım|Canlı|Haber|Rehber|Çağrı)(?=$|[^\p{L}\p{N}_])/iu;

interface TrackedTextNode {
  orig: string;
  applied: string;
}

function isSkippableElement(el: Element | null): boolean {
  if (!el) return true;
  if (el.closest('[translate="no"]')) return true;
  if (el.closest('[contenteditable="true"]')) return true;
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

function isTurkishSourceText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 2 || trimmed.length > 320) return false;
  if (/^[\d\s.,:%+\-–—€$/()·]+$/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  if (NON_TURKISH_SCRIPT_OR_DIACRITIC_RE.test(trimmed)) return false;
  return (
    UNIQUELY_TURKISH_CHAR_RE.test(trimmed) || TURKISH_UI_WORD_RE.test(trimmed)
  );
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
    const entries = Object.entries(map).slice(-500);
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
  const trackedNodesRef = useRef(new WeakMap<Text, TrackedTextNode>());
  const cacheRef = useRef<Partial<Record<UiLocale, Record<string, string>>>>({});
  const inFlightRef = useRef(new Set<string>());
  const isApplyingRef = useRef(false);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = LOCALE_BCP47[locale] || "en";
  }, [locale]);

  useEffect(() => {
    if (typeof document === "undefined") return;

    let cancelled = false;
    const abortController = new AbortController();
    let observer: MutationObserver | null = null;
    let rafId: number | null = null;

    // React'in kendi UiStrings sözlüğünden ürettiği metinler asla DOM localizer tarafından ezilmez
    const currentLocaleUiValues = new Set(
      Object.values(getUiStrings(locale)).map((v) => v.trim())
    );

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
          const tracked = trackedNodesRef.current.get(textNode);
          if (!tracked) continue;
          // Yalnızca bizim yazdığımız metin hâlâ duruyorsa geri yükle; React güncellediyse dokunma
          if (textNode.nodeValue === tracked.applied) {
            if (textNode.nodeValue !== tracked.orig) {
              textNode.nodeValue = tracked.orig;
            }
          }
          trackedNodesRef.current.delete(textNode);
        }

        document
          .querySelectorAll<HTMLElement>(
            "[data-orig-placeholder], [data-orig-aria-label], [data-orig-title]"
          )
          .forEach((el) => {
            (["placeholder", "aria-label", "title"] as const).forEach((attr) => {
              const orig = el.getAttribute(`data-orig-${attr}`);
              const applied = el.getAttribute(`data-applied-${attr}`);
              if (orig !== null) {
                if (applied === null || el.getAttribute(attr) === applied) {
                  if (el.getAttribute(attr) !== orig) {
                    el.setAttribute(attr, orig);
                  }
                }
                el.removeAttribute(`data-orig-${attr}`);
                el.removeAttribute(`data-applied-${attr}`);
              }
            });
          });
      } finally {
        if (observer) observer.takeRecords();
        isApplyingRef.current = false;
      }
    };

    if (locale === "TR") {
      restoreAllToOriginal();
      return () => {
        cancelled = true;
        abortController.abort();
      };
    }

    let flushTimer: ReturnType<typeof setTimeout> | null = null;
    const pendingStrings = new Set<string>();

    const scheduleFlush = () => {
      if (cancelled || pendingStrings.size === 0 || flushTimer) return;
      flushTimer = setTimeout(async () => {
        flushTimer = null;
        if (cancelled || pendingStrings.size === 0) return;
        const batch = Array.from(pendingStrings).slice(0, 80);
        batch.forEach((s) => {
          pendingStrings.delete(s);
          inFlightRef.current.add(`${locale}::${s}`);
        });

        let shouldRescan = false;
        try {
          const res = await fetch("/api/i18n/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ targetLocale: locale, texts: batch }),
            signal: abortController.signal,
          });
          if (cancelled) return;
          if (res.ok) {
            const data = (await res.json()) as {
              translations?: Record<string, string>;
            };
            if (!cancelled && data.translations) {
              const validEntries = Object.entries(data.translations).filter(
                ([orig, tr]) =>
                  typeof tr === "string" &&
                  tr.trim().length > 0 &&
                  tr.trim() !== orig.trim()
              );
              if (validEntries.length > 0) {
                const updated = {
                  ...getCache(locale),
                  ...Object.fromEntries(validEntries),
                };
                cacheRef.current[locale] = updated;
                writeLocaleCache(locale, updated);
                shouldRescan = true;
              }
            }
          }
        } catch {
          // Ağ hatası veya iptal — kilitler finally bloğunda temizlenir
        } finally {
          batch.forEach((s) => inFlightRef.current.delete(`${locale}::${s}`));
          if (!cancelled) {
            if (shouldRescan) {
              scanAndApply();
            }
            if (pendingStrings.size > 0) {
              scheduleFlush();
            }
          }
        }
      }, 120);
    };

    const scanAndApply = () => {
      if (cancelled || isApplyingRef.current) return;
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
          let tracked = trackedNodesRef.current.get(textNode);

          // React bu düğümü kendi sözlüğüyle güncellediyse eski kaydı temizle
          if (
            tracked &&
            current !== tracked.applied &&
            current !== tracked.orig
          ) {
            trackedNodesRef.current.delete(textNode);
            tracked = undefined;
          }

          if (!tracked) {
            const trimmedCurrent = current.trim();
            if (!trimmedCurrent) continue;
            if (currentLocaleUiValues.has(trimmedCurrent)) continue;
            if (!isTurkishSourceText(current)) continue;
            tracked = { orig: current, applied: current };
            trackedNodesRef.current.set(textNode, tracked);
          }

          const trimmedOrig = tracked.orig.trim();
          const translated = cache[trimmedOrig];
          if (translated) {
            const leading = tracked.orig.match(/^\s*/)?.[0] ?? "";
            const trailing = tracked.orig.match(/\s*$/)?.[0] ?? "";
            const nextVal = `${leading}${translated}${trailing}`;
            if (textNode.nodeValue !== nextVal) {
              textNode.nodeValue = nextVal;
            }
            tracked.applied = nextVal;
          } else {
            // Farklı bir dilden geçiş yapıldıysa önceki dilin çevirisini ekranda bırakma
            if (textNode.nodeValue !== tracked.orig) {
              textNode.nodeValue = tracked.orig;
              tracked.applied = tracked.orig;
            }
            if (
              isTurkishSourceText(trimmedOrig) &&
              !inFlightRef.current.has(`${locale}::${trimmedOrig}`)
            ) {
              pendingStrings.add(trimmedOrig);
            }
          }
        }

        // placeholder, aria-label ve title niteliklerini de yerelleştir
        document
          .querySelectorAll<HTMLElement>(
            "input[placeholder], textarea[placeholder], [aria-label], [title]"
          )
          .forEach((el) => {
            if (el.closest('[translate="no"]')) return;
            if (el.closest('[contenteditable="true"]')) return;
            (["placeholder", "aria-label", "title"] as const).forEach((attr) => {
              const curr = el.getAttribute(attr);
              if (!curr) return;
              const origAttrName = `data-orig-${attr}`;
              const appliedAttrName = `data-applied-${attr}`;
              let origVal = el.getAttribute(origAttrName);
              const appliedVal = el.getAttribute(appliedAttrName);

              // React niteliği kendisi değiştirdiyse eski izlemeyi sıfırla
              if (
                origVal !== null &&
                appliedVal !== null &&
                curr !== appliedVal &&
                curr !== origVal
              ) {
                el.removeAttribute(origAttrName);
                el.removeAttribute(appliedAttrName);
                origVal = null;
              }

              if (origVal === null) {
                if (currentLocaleUiValues.has(curr.trim())) return;
                if (!isTurkishSourceText(curr)) return;
                origVal = curr;
                el.setAttribute(origAttrName, origVal);
                el.setAttribute(appliedAttrName, origVal);
              }

              const trimmed = origVal.trim();
              const tr = cache[trimmed];
              if (tr) {
                if (el.getAttribute(attr) !== tr) {
                  el.setAttribute(attr, tr);
                }
                el.setAttribute(appliedAttrName, tr);
              } else {
                if (el.getAttribute(attr) !== origVal) {
                  el.setAttribute(attr, origVal);
                  el.setAttribute(appliedAttrName, origVal);
                }
                if (
                  isTurkishSourceText(trimmed) &&
                  !inFlightRef.current.has(`${locale}::${trimmed}`)
                ) {
                  pendingStrings.add(trimmed);
                }
              }
            });
          });
      } finally {
        if (observer) observer.takeRecords();
        isApplyingRef.current = false;
      }

      if (!cancelled && pendingStrings.size > 0 && !flushTimer) {
        scheduleFlush();
      }
    };

    const scheduleScan = () => {
      if (cancelled || rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (!cancelled && !isApplyingRef.current) {
          scanAndApply();
        }
      });
    };

    scanAndApply();

    observer = new MutationObserver(() => {
      if (!cancelled && !isApplyingRef.current) {
        scheduleScan();
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["placeholder", "aria-label", "title"],
    });

    return () => {
      cancelled = true;
      abortController.abort();
      if (observer) observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (flushTimer) clearTimeout(flushTimer);
    };
  }, [locale]);

  return null;
}
