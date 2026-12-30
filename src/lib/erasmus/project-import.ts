import { inflateRawSync, inflateSync } from "zlib";
import {
  ActionCode,
  CallYear,
  ERASMUS_PROJECT_TOPICS,
  Ka1ActivityTypeId,
  getActionRuleSpec,
  isKa1MobilityAction,
} from "./rules";
import {
  DEFAULT_BACKGROUND_PROFILE,
  DEFAULT_FOLLOW_UP,
  DEFAULT_SUMMARY_PARTS,
  DraftPartnerEntry,
  DraftWorkPackageEntry,
  OfficialBackgroundProfile,
  OfficialFollowUpAnswers,
  OfficialMobilityFlow,
  OfficialObjectiveItem,
  OfficialSummaryParts,
  ProjectPreparationDraft,
} from "./consistency";
import {
  FormSectionKey,
  getFormStepsForAction,
} from "./form-workflow";

export interface ImportedSectionReport {
  stepKey: FormSectionKey;
  titleTr: string;
  filled: boolean;
  charCount: number;
  excerptTr: string;
  sourceHintTr: string;
}

export interface ProjectImportResponse {
  ok: true;
  mode: "gemini" | "heuristic_fallback";
  fileName: string;
  extractedCharCount: number;
  detectedActionCode: ActionCode;
  detectedCallYear: CallYear;
  detectedTitle: string;
  detectedAcronym: string;
  confidencePct: number;
  draftPatch: Partial<ProjectPreparationDraft>;
  sectionReports: ImportedSectionReport[];
  warnings: string[];
}

export const MAX_IMPORT_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_XML_UNCOMPRESSED_BYTES = 25 * 1024 * 1024; // 25 MB safety cap
const MAX_PDF_STREAM_UNCOMPRESSED_BYTES = 10 * 1024 * 1024;
const MAX_PDF_TOTAL_UNCOMPRESSED_BYTES = 35 * 1024 * 1024;

export const VALID_ACTION_CODES: ActionCode[] = [
  "KA122-SCH",
  "KA122-ADU",
  "KA121-VET",
  "KA210-SCH",
  "KA210-ADU",
  "KA210-YOU",
  "KA220-SCH",
];

const COUNTRY_NAME_TO_ISO2: Record<string, string> = {
  tr: "TR",
  türkiye: "TR",
  turkiye: "TR",
  turkey: "TR",
  de: "DE",
  almanya: "DE",
  germany: "DE",
  deutschland: "DE",
  es: "ES",
  ispanya: "ES",
  spain: "ES",
  españa: "ES",
  it: "IT",
  italya: "IT",
  italy: "IT",
  italia: "IT",
  fr: "FR",
  fransa: "FR",
  france: "FR",
  pt: "PT",
  portekiz: "PT",
  portugal: "PT",
  pl: "PL",
  polonya: "PL",
  poland: "PL",
  nl: "NL",
  hollanda: "NL",
  netherlands: "NL",
  be: "BE",
  belçika: "BE",
  belcika: "BE",
  belgium: "BE",
  at: "AT",
  avusturya: "AT",
  austria: "AT",
  se: "SE",
  isveç: "SE",
  isvec: "SE",
  sweden: "SE",
  fi: "FI",
  finlandiya: "FI",
  finland: "FI",
  dk: "DK",
  danimarka: "DK",
  denmark: "DK",
  no: "NO",
  norveç: "NO",
  norvec: "NO",
  norway: "NO",
  is: "IS",
  izlanda: "IS",
  iceland: "IS",
  li: "LI",
  lihtenştayn: "LI",
  liechtenstein: "LI",
  gr: "GR",
  el: "GR",
  yunanistan: "GR",
  greece: "GR",
  ro: "RO",
  romanya: "RO",
  romania: "RO",
  bg: "BG",
  bulgaristan: "BG",
  bulgaria: "BG",
  hu: "HU",
  macaristan: "HU",
  hungary: "HU",
  cz: "CZ",
  çekya: "CZ",
  cekya: "CZ",
  czechia: "CZ",
  "czech republic": "CZ",
  sk: "SK",
  slovakya: "SK",
  slovakia: "SK",
  si: "SI",
  slovenya: "SI",
  slovenia: "SI",
  hr: "HR",
  hırvatistan: "HR",
  hirvatistan: "HR",
  croatia: "HR",
  ee: "EE",
  estonya: "EE",
  estonia: "EE",
  lv: "LV",
  letonya: "LV",
  latvia: "LV",
  lt: "LT",
  litvanya: "LT",
  lithuania: "LT",
  ie: "IE",
  irlanda: "IE",
  ireland: "IE",
  cy: "CY",
  "güney kıbrıs": "CY",
  cyprus: "CY",
  mt: "MT",
  malta: "MT",
  lu: "LU",
  lüksemburg: "LU",
  luxembourg: "LU",
  mk: "MK",
  "kuzey makedonya": "MK",
  "north macedonia": "MK",
  rs: "RS",
  sırbistan: "RS",
  sirbistan: "RS",
  serbia: "RS",
  me: "ME",
  karadağ: "ME",
  montenegro: "ME",
  al: "AL",
  arnavutluk: "AL",
  albania: "AL",
  ba: "BA",
  "bosna hersek": "BA",
  "bosnia and herzegovina": "BA",
  md: "MD",
  moldova: "MD",
  ua: "UA",
  ukrayna: "UA",
  ukraine: "UA",
  ge: "GE",
  gürcistan: "GE",
  georgia: "GE",
  ch: "CH",
  isviçre: "CH",
  switzerland: "CH",
  gb: "GB",
  uk: "GB",
  ingiltere: "GB",
  "birleşik krallık": "GB",
  "united kingdom": "GB",
};

const VALID_ISO2_SET = new Set(Object.values(COUNTRY_NAME_TO_ISO2));

const PLACEHOLDER_OIDS = new Set([
  "E00000000",
  "E11111111",
  "E12345678",
  "E87654321",
  "E99999999",
  "E01234567",
]);

function normalizeText(raw: string): string {
  return raw
    .replace(/\uFEFF/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function wordXmlToPlainText(xml: string): string {
  const withMarkers = xml
    // Remove deleted revisions so tracked deletions don't pollute extracted text
    .replace(/<w:del\b[\s\S]*?<\/w:del>/gi, "")
    .replace(/<w:tab\b[^>]*\/>/gi, "\t")
    .replace(/<w:br\b[^>]*\/>/gi, "\n")
    .replace(/<w:cr\b[^>]*\/>/gi, "\n")
    .replace(/<\/w:tc>/gi, " | ")
    .replace(/<\/w:tr>/gi, "\n")
    .replace(/<\/w:p>/gi, "\n")
    .replace(/<w:p\b[^>]*\/>/gi, "\n");

  const stripped = withMarkers.replace(/<[^>]+>/g, "");
  const decoded = decodeXmlEntities(stripped)
    .replace(/\s*\|\s*\n/g, "\n")
    .replace(/(\|\s*){2,}/g, "| ");
  return normalizeText(decoded);
}

interface ZipEntry {
  fileName: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

function readZipCentralDirectory(buffer: Buffer): ZipEntry[] | null {
  if (buffer.length < 22) return null;
  const minOffset = Math.max(0, buffer.length - 65557);
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= minOffset; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return null;

  const entryCount = buffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  if (cdOffset >= buffer.length) return null;

  const entries: ZipEntry[] = [];
  let offset = cdOffset;
  for (let i = 0; i < entryCount && offset + 46 <= buffer.length; i++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) break;
    const compressionMethod = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const uncompressedSize = buffer.readUInt32LE(offset + 24);
    const fileNameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const localHeaderOffset = buffer.readUInt32LE(offset + 42);
    const nameStart = offset + 46;
    const nameEnd = nameStart + fileNameLen;
    if (nameEnd > buffer.length) break;

    const fileName = buffer.toString("utf8", nameStart, nameEnd).replace(/\\/g, "/");
    entries.push({
      fileName,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
    offset = nameEnd + extraLen + commentLen;
  }
  return entries.length > 0 ? entries : null;
}

function inflateZipEntry(buffer: Buffer, entry: ZipEntry): Buffer | null {
  const lh = entry.localHeaderOffset;
  if (lh + 30 > buffer.length) return null;
  if (buffer.readUInt32LE(lh) !== 0x04034b50) return null;

  const fileNameLen = buffer.readUInt16LE(lh + 26);
  const extraLen = buffer.readUInt16LE(lh + 28);
  const dataStart = lh + 30 + fileNameLen + extraLen;
  if (dataStart > buffer.length) return null;

  const dataEnd =
    entry.compressedSize > 0
      ? Math.min(buffer.length, dataStart + entry.compressedSize)
      : buffer.length;
  const compressedSlice = buffer.subarray(dataStart, dataEnd);

  if (entry.compressionMethod === 0) {
    if (compressedSlice.length > MAX_XML_UNCOMPRESSED_BYTES) return null;
    return compressedSlice;
  }
  if (entry.compressionMethod === 8) {
    return inflateRawSync(compressedSlice, {
      maxOutputLength: MAX_XML_UNCOMPRESSED_BYTES,
    });
  }
  return null;
}

/**
 * Zero-dependency Node.js `.docx` extractor using built-in `zlib.inflateRawSync`.
 * Supports stored (method=0) and deflated (method=8) ZIP entries, including data descriptors.
 */
export function extractTextFromDocx(buffer: Buffer): {
  text: string;
  warnings: string[];
} {
  const warnings: string[] = [];
  if (buffer.length < 4 || buffer.readUInt32LE(0) !== 0x04034b50) {
    warnings.push(
      "Dosya geçerli bir .docx (ZIP/OOXML) arşivi olarak doğrulanamadı; alternatif metin taraması denendi."
    );
    return extractTextFromDoc(buffer);
  }

  let xmlBuffers: Buffer[] = [];
  const centralEntries = readZipCentralDirectory(buffer);

  if (centralEntries) {
    const docEntry = centralEntries.find(
      (e) => e.fileName.toLowerCase() === "word/document.xml"
    );
    if (docEntry) {
      try {
        const raw = inflateZipEntry(buffer, docEntry);
        if (raw) xmlBuffers.push(raw);
      } catch {
        warnings.push("word/document.xml açılırken ZIP sıkıştırma hatası oluştu.");
      }
    }
    // Check optional header/table supplementary text if main doc is sparse
    if (xmlBuffers.length === 0) {
      const altEntries = centralEntries.filter((e) =>
        /^word\/(document|header\d*|footer\d*|footnotes)\.xml$/i.test(e.fileName)
      );
      for (const e of altEntries) {
        try {
          const raw = inflateZipEntry(buffer, e);
          if (raw) xmlBuffers.push(raw);
        } catch {
          // ignore secondary entry failure
        }
      }
    }
  } else {
    // Fallback: sequential local file header scan
    let offset = 0;
    while (offset + 30 <= buffer.length) {
      if (buffer.readUInt32LE(offset) !== 0x04034b50) {
        offset += 1;
        continue;
      }
      const compressionMethod = buffer.readUInt16LE(offset + 8);
      const compressedSize = buffer.readUInt32LE(offset + 18);
      const fileNameLen = buffer.readUInt16LE(offset + 26);
      const extraLen = buffer.readUInt16LE(offset + 28);
      const nameStart = offset + 30;
      const nameEnd = nameStart + fileNameLen;
      const dataStart = nameEnd + extraLen;
      if (dataStart > buffer.length) break;

      const fileName = buffer.toString("utf8", nameStart, nameEnd).replace(/\\/g, "/");
      const dataEnd =
        compressedSize > 0
          ? Math.min(buffer.length, dataStart + compressedSize)
          : buffer.length;

      if (fileName.toLowerCase() === "word/document.xml") {
        try {
          const slice = buffer.subarray(dataStart, dataEnd);
          const raw =
            compressionMethod === 0
              ? slice
              : compressionMethod === 8
              ? inflateRawSync(slice, { maxOutputLength: MAX_XML_UNCOMPRESSED_BYTES })
              : null;
          if (raw) xmlBuffers = [raw];
        } catch {
          warnings.push("word/document.xml yedek taramada açılamadı.");
        }
        break;
      }
      offset = compressedSize > 0 ? dataEnd : dataStart + 1;
    }
  }

  if (xmlBuffers.length === 0) {
    warnings.push(
      ".docx arşivi içinde word/document.xml bulunamadı. Dosyanın bozuk olmadığından veya şifrelenmediğinden emin olun."
    );
    return { text: "", warnings };
  }

  const combinedText = xmlBuffers
    .map((b) => wordXmlToPlainText(b.toString("utf8")))
    .filter(Boolean)
    .join("\n\n");

  const finalText = normalizeText(combinedText);
  if (finalText.length < 80) {
    warnings.push(
      ".docx belgesinden çok az metin çıkarıldı; içerik görsel/taranmış tablo olarak eklenmiş olabilir."
    );
  }
  return { text: finalText, warnings };
}

const DOC_NOISE_REGEX =
  /^(Root Entry|WordDocument|SummaryInformation|DocumentSummaryInformation|CompObj|Data|1Table|0Table|ObjectPool|Microsoft Word|Normal\.dot|Times New Roman|Calibri|Arial|Courier New|Cambria|Segoe UI|Tahoma|Verdana|Symbol|Wingdings|MS Shell Dlg|Content_Types|_rels|http:\/\/schemas\.)/i;

function isReadableChunk(chunk: string): boolean {
  const s = chunk.trim();
  if (s.length < 18) return false;
  if (DOC_NOISE_REGEX.test(s)) return false;
  const letterCount = (s.match(/[A-Za-zÇĞİÖŞÜçğıöşüÀ-ÿ]/g) || []).length;
  const spaceCount = (s.match(/\s/g) || []).length;
  if (letterCount < s.length * 0.45) return false;
  if (s.length > 30 && spaceCount === 0) return false;
  return true;
}

/**
 * Safe fallback text extractor for legacy binary `.doc` files.
 * Extracts readable UTF-16LE and Latin-1/UTF-8 text runs and advises upgrading to `.docx` or `.pdf`.
 */
export function extractTextFromDoc(buffer: Buffer): {
  text: string;
  warnings: string[];
} {
  const warnings: string[] = [];

  // 1) UTF-16LE runs (standard for Unicode Word 97-2003 .doc streams)
  const utf16Runs: string[] = [];
  let current: number[] = [];
  const flushUtf16 = () => {
    if (current.length >= 16) {
      let str = "";
      for (let k = 0; k < current.length; k += 4096) {
        str += String.fromCharCode(...current.slice(k, k + 4096));
      }
      const trimmed = str.trim();
      if (isReadableChunk(trimmed)) utf16Runs.push(trimmed);
    }
    current = [];
  };
  const limit = Math.min(buffer.length - 1, 8 * 1024 * 1024);
  for (let i = 0; i < limit; i += 2) {
    const code = buffer.readUInt16LE(i);
    const isOk =
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code <= 0x7e) ||
      (code >= 0x00a0 && code <= 0x024f) ||
      code === 0x20ac ||
      code === 0x2013 ||
      code === 0x2014 ||
      code === 0x2018 ||
      code === 0x2019 ||
      code === 0x201c ||
      code === 0x201d ||
      code === 0x2022;
    if (isOk) {
      current.push(code === 0x0d ? 0x0a : code);
    } else {
      flushUtf16();
    }
  }
  flushUtf16();

  // 2) Single-byte / UTF-8 readable runs fallback
  const asciiSource = buffer
    .subarray(0, Math.min(buffer.length, 8 * 1024 * 1024))
    .toString("latin1");
  const asciiMatches =
    asciiSource.match(/[A-Za-z0-9ÇĞİÖŞÜçğıöşü.,;:!?()[\]{}%€/\-_'" \n\t]{24,}/g) ||
    [];
  const asciiRuns = asciiMatches.map((s) => s.trim()).filter(isReadableChunk);

  const utf16Text = normalizeText(utf16Runs.join("\n"));
  const asciiText = normalizeText(asciiRuns.join("\n"));
  const bestText = utf16Text.length >= asciiText.length ? utf16Text : asciiText;

  if (bestText.length < 250) {
    warnings.push(
      "Eski ikili (.doc) dosya biçiminden sınırlı metin okunabildi. En doğru sonuç için belgeyi .docx veya .pdf olarak yeniden kaydedip yüklemenizi öneririz."
    );
  } else {
    warnings.push(
      "Eski (.doc) biçimi yedek metin tarayıcıyla okundu; biçim ve tablo doğruluğu için .docx veya .pdf kullanmanız önerilir."
    );
  }

  return { text: bestText, warnings };
}

function decodePdfLiteralString(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== "\\") {
      out += ch;
      continue;
    }
    i += 1;
    if (i >= raw.length) break;
    const esc = raw[i];
    if (esc === "n") out += "\n";
    else if (esc === "r") out += "\r";
    else if (esc === "t") out += "\t";
    else if (esc === "b") out += "\b";
    else if (esc === "f") out += "\f";
    else if (esc === "(" || esc === ")" || esc === "\\") out += esc;
    else if (esc === "\r" && raw[i + 1] === "\n") i += 1;
    else if (esc === "\n" || esc === "\r") {
      // line continuation
    } else if (esc >= "0" && esc <= "7") {
      let oct = esc;
      if (raw[i + 1] >= "0" && raw[i + 1] <= "7") {
        i += 1;
        oct += raw[i];
      }
      if (raw[i + 1] >= "0" && raw[i + 1] <= "7") {
        i += 1;
        oct += raw[i];
      }
      out += String.fromCharCode(parseInt(oct, 8) & 0xff);
    } else {
      out += esc;
    }
  }
  return out;
}

function decodePdfHexString(hexRaw: string): string {
  const clean = hexRaw.replace(/[^0-9a-fA-F]/g, "");
  if (!clean) return "";
  const padded = clean.length % 2 === 1 ? `${clean}0` : clean;
  const bytes = Buffer.from(padded, "hex");
  // UTF-16BE BOM
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    let out = "";
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    }
    return out;
  }
  return bytes.toString("latin1");
}

function extractTextFromPdfContentStream(content: string): string[] {
  const lines: string[] = [];
  const btRegex = /BT\b([\s\S]*?)\bET/g;
  let match: RegExpExecArray | null;

  while ((match = btRegex.exec(content)) !== null) {
    const block = match[1];
    let currentLine = "";
    let i = 0;

    while (i < block.length) {
      const ch = block[i];
      if (ch === "(") {
        // Parse literal string with balanced parens and escapes
        let depth = 1;
        let raw = "";
        i += 1;
        while (i < block.length && depth > 0) {
          const c = block[i];
          if (c === "\\" && i + 1 < block.length) {
            raw += c + block[i + 1];
            i += 2;
            continue;
          }
          if (c === "(") depth += 1;
          else if (c === ")") {
            depth -= 1;
            if (depth === 0) {
              i += 1;
              break;
            }
          }
          raw += c;
          i += 1;
        }
        currentLine += decodePdfLiteralString(raw);
        continue;
      }

      if (ch === "<" && block[i + 1] !== "<") {
        const end = block.indexOf(">", i + 1);
        if (end !== -1) {
          currentLine += decodePdfHexString(block.slice(i + 1, end));
          i = end + 1;
          continue;
        }
      }

      if (ch === "T" && (block[i + 1] === "d" || block[i + 1] === "D" || block[i + 1] === "*" || block[i + 1] === "m")) {
        if (currentLine.trim()) {
          lines.push(currentLine.trim());
          currentLine = "";
        }
        i += 2;
        continue;
      }

      if (ch === "'" || ch === '"') {
        if (currentLine.trim()) {
          lines.push(currentLine.trim());
          currentLine = "";
        }
        i += 1;
        continue;
      }

      // Negative kerning numbers in TJ arrays (e.g., -250) often indicate word spaces
      if (ch === "-" && block[i + 1] >= "1" && block[i + 1] <= "9") {
        const numMatch = block.slice(i).match(/^-(\d+(?:\.\d+)?)/);
        if (numMatch) {
          const kern = parseFloat(numMatch[1]);
          if (kern >= 120 && currentLine && !currentLine.endsWith(" ")) {
            currentLine += " ";
          }
          i += numMatch[0].length;
          continue;
        }
      }

      i += 1;
    }

    if (currentLine.trim()) lines.push(currentLine.trim());
  }

  return lines;
}

/**
 * Pure-Node fallback PDF text extractor.
 * Decompresses FlateDecode streams via `zlib.inflateSync` and parses `BT..ET` text operators.
 * When `GEMINI_API_KEY` is available, the API route sends PDF bytes directly via `inlineData`.
 */
export function extractTextFromPdfFallback(buffer: Buffer): {
  text: string;
  warnings: string[];
} {
  const warnings: string[] = [];
  const extractedLines: string[] = [];
  let totalInflated = 0;

  const streamMarker = Buffer.from("stream");
  const endStreamMarker = Buffer.from("endstream");

  let pos = 0;
  while (pos < buffer.length && totalInflated < MAX_PDF_TOTAL_UNCOMPRESSED_BYTES) {
    const startIdx = buffer.indexOf(streamMarker, pos);
    if (startIdx === -1) break;

    // Ensure "stream" is not part of "endstream"
    if (startIdx >= 3 && buffer.toString("latin1", startIdx - 3, startIdx) === "end") {
      pos = startIdx + streamMarker.length;
      continue;
    }

    let dataStart = startIdx + streamMarker.length;
    if (buffer[dataStart] === 0x0d && buffer[dataStart + 1] === 0x0a) dataStart += 2;
    else if (buffer[dataStart] === 0x0a || buffer[dataStart] === 0x0d) dataStart += 1;
    else {
      pos = startIdx + streamMarker.length;
      continue;
    }

    const endIdx = buffer.indexOf(endStreamMarker, dataStart);
    if (endIdx === -1) break;

    let dataEnd = endIdx;
    if (dataEnd > dataStart && buffer[dataEnd - 1] === 0x0a) dataEnd -= 1;
    if (dataEnd > dataStart && buffer[dataEnd - 1] === 0x0d) dataEnd -= 1;

    const headerSlice = buffer
      .subarray(Math.max(0, startIdx - 320), startIdx)
      .toString("latin1");
    const streamSlice = buffer.subarray(dataStart, dataEnd);
    pos = endIdx + endStreamMarker.length;

    if (streamSlice.length === 0) continue;

    let decodedContent: string | null = null;
    const looksFlate =
      /\/FlateDecode\b/i.test(headerSlice) ||
      (streamSlice.length > 2 && streamSlice[0] === 0x78);

    if (looksFlate && !/\/DCTDecode|\/JPXDecode|\/JBIG2Decode/i.test(headerSlice)) {
      try {
        const inflated = inflateSync(streamSlice, {
          maxOutputLength: MAX_PDF_STREAM_UNCOMPRESSED_BYTES,
        });
        totalInflated += inflated.length;
        decodedContent = inflated.toString("latin1");
      } catch {
        try {
          const inflatedRaw = inflateRawSync(streamSlice, {
            maxOutputLength: MAX_PDF_STREAM_UNCOMPRESSED_BYTES,
          });
          totalInflated += inflatedRaw.length;
          decodedContent = inflatedRaw.toString("latin1");
        } catch {
          // ignore non-deflate or corrupted stream
        }
      }
    } else if (!/\/Image\b|\/DCTDecode|\/JPXDecode/i.test(headerSlice)) {
      decodedContent = streamSlice.toString("latin1");
    }

    if (decodedContent && decodedContent.includes("BT")) {
      const lines = extractTextFromPdfContentStream(decodedContent);
      for (const l of lines) {
        if (l.trim().length > 0) extractedLines.push(l);
      }
    }
  }

  // Filter out binary-looking lines
  const cleanLines = extractedLines.filter((line) => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    const printable = (
      trimmed.match(/[A-Za-z0-9ÇĞİÖŞÜçğıöşüÀ-ÿ.,;:!?()[\]{}%€/\-_'" ]/g) || []
    ).length;
    return printable >= trimmed.length * 0.65;
  });

  const text = normalizeText(cleanLines.join("\n"));

  if (text.length < 100) {
    warnings.push(
      "PDF'den yedek ayrıştırıcı ile yeterli metin çıkarılamadı (taranmış görsel veya özel CID font kodlaması olabilir). En yüksek doğruluk için GEMINI_API_KEY yapılandırması veya .docx/.txt yükleme önerilir."
    );
  } else {
    warnings.push(
      "PDF metni yerel yedek ayrıştırıcı ile okundu; Türkçe karakterler ve tablo yapısını kontrol edin (Gemini etkinleştirildiğinde PDF doğrudan yapay zekâya okutulur)."
    );
  }

  return { text, warnings };
}

function decodeTextBuffer(buffer: Buffer): string {
  const utf8 = buffer.toString("utf8");
  const replacements = (utf8.match(/\uFFFD/g) || []).length;
  if (replacements > 2 && replacements / Math.max(1, utf8.length) > 0.002) {
    try {
      const decoder = new TextDecoder("windows-1254");
      return normalizeText(decoder.decode(buffer));
    } catch {
      return normalizeText(buffer.toString("latin1"));
    }
  }
  return normalizeText(utf8);
}

export function extractTextFromFile(
  fileName: string,
  mimeType: string,
  buffer: Buffer
): {
  text: string;
  ext: "pdf" | "docx" | "doc" | "txt" | "md" | "unknown";
  warnings: string[];
} {
  const lowerName = (fileName || "").toLowerCase().trim();
  const lowerMime = (mimeType || "").toLowerCase().trim();

  if (lowerName.endsWith(".pdf") || lowerMime === "application/pdf") {
    const res = extractTextFromPdfFallback(buffer);
    return { ...res, ext: "pdf" };
  }
  if (
    lowerName.endsWith(".docx") ||
    lowerMime.includes("wordprocessingml.document")
  ) {
    const res = extractTextFromDocx(buffer);
    return { ...res, ext: "docx" };
  }
  if (lowerName.endsWith(".doc") || lowerMime === "application/msword") {
    const res = extractTextFromDoc(buffer);
    return { ...res, ext: "doc" };
  }
  if (lowerName.endsWith(".md") || lowerMime === "text/markdown") {
    return { text: decodeTextBuffer(buffer), ext: "md", warnings: [] };
  }
  if (lowerName.endsWith(".txt") || lowerMime === "text/plain") {
    return { text: decodeTextBuffer(buffer), ext: "txt", warnings: [] };
  }

  // Magic-byte sniffing if filename had no recognized extension
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    const res = extractTextFromPdfFallback(buffer);
    return { ...res, ext: "pdf" };
  }
  if (buffer.length >= 4 && buffer.readUInt32LE(0) === 0x04034b50) {
    const res = extractTextFromDocx(buffer);
    return { ...res, ext: "docx" };
  }

  return {
    text: "",
    ext: "unknown",
    warnings: [
      "Desteklenmeyen dosya biçimi. Lütfen .pdf, .docx, .doc, .txt veya .md yükleyin.",
    ],
  };
}

export function detectActionCode(text: string, preferred?: string): ActionCode {
  if (preferred && VALID_ACTION_CODES.includes(preferred.trim().toUpperCase() as ActionCode)) {
    return preferred.trim().toUpperCase() as ActionCode;
  }

  const upper = text.toUpperCase();
  const upperTr = text.toLocaleUpperCase("tr-TR");
  const hay = `${upper}\n${upperTr}`;
  for (const code of VALID_ACTION_CODES) {
    const flexPattern = new RegExp(code.replace("-", "[\\s\\-–—_]?"), "i");
    if (flexPattern.test(upper)) return code;
  }

  // Contextual clues when explicit code is missing
  if (/KA122/i.test(upper)) {
    if (/ADULT|YETİŞKİN|YETISKIN|HALK EĞİTİM|ADU\b/.test(hay)) return "KA122-ADU";
    return "KA122-SCH";
  }
  if (/KA121|KA120|ACCREDITED|AKREDİTE|AKREDITE/.test(hay)) {
    return "KA121-VET";
  }
  if (/KA220|COOPERATION PARTNERSHIPS|İŞBİRLİĞİ ORTAKLIĞI|ISBIRLIGI ORTAKLIGI/.test(hay)) {
    return "KA220-SCH";
  }
  if (/KA210|SMALL-SCALE|KÜÇÜK ÖLÇEKLİ|KUCUK OLCEKLI/.test(hay)) {
    if (/YOUTH|GENÇLİK|GENCLIK|YOU\b/.test(hay)) return "KA210-YOU";
    if (/ADULT|YETİŞKİN|YETISKIN|ADU\b/.test(hay)) return "KA210-ADU";
    return "KA210-SCH";
  }

  if (/YETİŞKİN EĞİTİM|YETISKIN EGITIM|ADULT EDUCATION|EPALE/.test(hay)) return "KA122-ADU";
  if (/MESLEKİ EĞİTİM|MESLEKI EGITIM|ERASMUSPRO|VOCATIONAL EDUCATION|\bVET\b/.test(hay)) {
    return "KA121-VET";
  }
  if (/GENÇLİK|GENCLIK|YOUTH EXCHANGE|\bYOU\b/.test(hay)) return "KA210-YOU";
  if (/LUMP SUM|GÖTÜRÜ HİBE|GOTURU HIBE|İŞ PAKETİ|IS PAKETI|WORK PACKAGE|\bWP1\b/.test(hay)) {
    return "KA210-SCH";
  }
  return "KA122-SCH";
}

export function detectCallYear(
  text: string,
  preferred?: number | string
): CallYear {
  const prefNum = Number(preferred);
  if (prefNum === 2027) return 2027;
  if (prefNum === 2026) return 2026;

  if (/\b2027\b[\s\-–—]*(?:R[12]|çağrı|call|KA1|KA2|başvuru|application)/i.test(text)) {
    return 2027;
  }
  if (/\b2026\b[\s\-–—]*(?:R[12]|çağrı|call|KA1|KA2|başvuru|application)/i.test(text)) {
    return 2026;
  }
  if (/\bcall\s*2027\b|\b2027\s*yılı\b/i.test(text)) return 2027;
  return 2026;
}

function normTr(s: string): string {
  return s.toLocaleLowerCase("tr-TR").replace(/i\u0307/g, "i");
}

function normalizeCountryIso2(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const cleanedTr = normTr(raw.trim());
  const cleanedEn = raw.trim().toLowerCase().replace(/i\u0307/g, "i");
  if (!cleanedTr) return "";
  if (COUNTRY_NAME_TO_ISO2[cleanedTr]) return COUNTRY_NAME_TO_ISO2[cleanedTr];
  if (COUNTRY_NAME_TO_ISO2[cleanedEn]) return COUNTRY_NAME_TO_ISO2[cleanedEn];
  const upper = cleanedEn.toUpperCase();
  if (VALID_ISO2_SET.has(upper)) return upper;
  for (const [name, iso] of Object.entries(COUNTRY_NAME_TO_ISO2)) {
    if (name.length >= 4 && (cleanedTr.includes(name) || cleanedEn.includes(name))) {
      return iso;
    }
  }
  return "";
}

function cleanOid(raw: unknown, allowedText?: string): string {
  if (typeof raw !== "string") return "";
  const match = raw.toUpperCase().match(/\bE\d{8}\b/);
  if (!match) return "";
  const oid = match[0];
  if (PLACEHOLDER_OIDS.has(oid)) return "";
  if (allowedText && !allowedText.toUpperCase().includes(oid)) return "";
  return oid;
}

function safeString(val: unknown, maxLen = 5000): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function safeInt(val: unknown, min: number, max: number, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function detectTopicsFromText(text: string): string[] {
  const lower = `${normTr(text)}\n${text.toLowerCase().replace(/i\u0307/g, "i")}`;
  const scored: { labelEn: string; score: number }[] = [];

  const extraKeywords: Record<string, string[]> = {
    env_climate: ["iklim", "climate", "çevre", "environment", "karbon", "sürdürülebilirlik"],
    green_skills: ["yeşil beceri", "green skill", "ekoloji", "enerji", "sıfır atık"],
    digital_skills: ["dijital beceri", "digital skill", "yapay zek", "ai ", "kodlama", "stem"],
    digital_content: ["dijital içerik", "e-öğrenme", "digital content", "lms", "pedagoji"],
    inclusion_equality: ["kapsayıc", "inclusion", "dezavantaj", "equality", "eşitlik", "engelli"],
    refugees_migrants: ["mülteci", "göçmen", "refugee", "migrant", "entegrasyon"],
    basic_skills: ["temel beceri", "basic skill", "okuryazarlık", "matematik"],
    key_competences: ["anahtar yetkinlik", "key competence"],
    health_wellbeing: ["sağlık", "iyi oluş", "wellbeing", "mental health", "ruh sağlığı"],
    foreign_languages: ["yabancı dil", "foreign language", "ingilizce", "clil", "ols"],
    democratic_participation: ["demokratik", "katılım", "civic", "vatandaşlık"],
    cultural_heritage: ["kültürel miras", "cultural heritage", "sanat", "müze"],
    entrepreneurship: ["girişimcilik", "entrepreneur"],
    community_development: ["toplum kalkınma", "community development", "yerel topluluk"],
    media_literacy: ["medya okuryazar", "dezenformasyon", "media literacy", "disinformation"],
    new_curricula: ["müfredat", "curricula", "curriculum", "kurs geliştirme"],
    active_ageing: ["aktif yaşlanma", "active ageing", "yaşlı"],
    bridging_intercultural: ["kültürlerarası", "kuşaklararası", "intercultural", "intergenerational"],
    recognition_validation: ["europass", "tanınma", "belgelendirme", "recognition", "certification"],
    rural_development: ["kırsal", "rural", "köy"],
    gender_equality: ["cinsiyet eşitliği", "gender equality", "kadın"],
    early_school_leaving: ["okul terk", "early school leaving", "devamsızlık"],
    quality_assurance: ["kalite güvence", "quality assurance"],
    teaching_methods: ["öğretim yöntem", "yenilikçi öğretim", "teaching method", "job-shadowing"],
  };

  for (const topic of ERASMUS_PROJECT_TOPICS) {
    let score = 0;
    if (lower.includes(topic.labelEn.toLowerCase())) score += 5;
    if (lower.includes(topic.labelTr.toLowerCase())) score += 5;
    const kwList = extraKeywords[topic.id] || [];
    for (const kw of kwList) {
      if (lower.includes(kw)) score += 2;
    }
    if (score > 0) scored.push({ labelEn: topic.labelEn, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.labelEn);
}

/**
 * Classifies and sanitizes a partial draftPatch (from either Gemini JSON or heuristics)
 * so every field conforms cleanly to `ProjectPreparationDraft` and cannot break the UI.
 */
export function sanitizeDraftPatch(
  raw: Record<string, unknown>,
  fallbackAction: ActionCode,
  fallbackYear: CallYear,
  rawSourceText: string
): Partial<ProjectPreparationDraft> {
  const actionCode = detectActionCode(
    `${safeString(raw.actionCode, 30)}`,
    VALID_ACTION_CODES.includes(String(raw.actionCode || "").toUpperCase() as ActionCode)
      ? String(raw.actionCode)
      : fallbackAction
  );
  const callYear: CallYear =
    Number(raw.callYear) === 2027
      ? 2027
      : Number(raw.callYear) === 2026
      ? 2026
      : fallbackYear;

  const spec = getActionRuleSpec(actionCode, callYear);
  const patch: Partial<ProjectPreparationDraft> = {
    actionCode,
    callYear,
  };

  const strFields: (keyof ProjectPreparationDraft)[] = [
    "title",
    "titleEn",
    "acronym",
    "applicationLanguage",
    "nationalAgencyCode",
    "startDate",
    "accreditationCode",
    "priorityTheme",
    "secondaryPriority",
    "targetAgeGroup",
    "applicantWebsite",
    "supportingOrganisationsNote",
    "summary",
    "summaryEn",
    "needsAnalysis",
    "evidenceBaseline",
    "participantProfile",
    "barriersAndInclusion",
    "consultedStakeholders",
    "priorityAlignment",
    "europeanAddedValue",
    "objectives",
    "smartIndicators",
    "cooperationGovernance",
    "activitiesAndMethodology",
    "disseminationPlan",
    "evaluationRecognition",
    "sustainabilityPlan",
    "riskMitigation",
    "safeguardingAndDataProtection",
    "greenAndDigitalPractices",
    "budgetJustification",
    "applicantProfileAndExperience",
    "specialCostsAndInclusionSupport",
  ];

  const maxLenMap: Partial<Record<keyof ProjectPreparationDraft, number>> = {
    title: 250,
    titleEn: 250,
    acronym: 30,
    applicationLanguage: 10,
    nationalAgencyCode: 10,
    startDate: 20,
    accreditationCode: 60,
    priorityTheme: 200,
    secondaryPriority: 200,
    targetAgeGroup: 120,
    applicantWebsite: 200,
  };

  for (const key of strFields) {
    const val = safeString(raw[key], maxLenMap[key] ?? 5000);
    if (val) {
      (patch as Record<string, unknown>)[key] = val;
    }
  }

  const defaultDuration = Math.min(
    spec.durationMonths.max,
    Math.max(spec.durationMonths.min, 12)
  );

  if (raw.durationMonths !== undefined) {
    const dur = safeInt(raw.durationMonths, 3, 36, defaultDuration);
    patch.durationMonths = dur;
  }

  if (raw.callRound === "R2" || raw.callRound === "R1") {
    patch.callRound = raw.callRound;
  }

  if (raw.ka1ProjectType === "mobility_consortium_coordinator" || raw.ka1ProjectType === "individual_organisation") {
    patch.ka1ProjectType = raw.ka1ProjectType;
  }

  if (typeof raw.hasSupportingOrganisations === "boolean") {
    patch.hasSupportingOrganisations = raw.hasSupportingOrganisations;
  }

  if (Array.isArray(raw.selectedTopics)) {
    const topics = raw.selectedTopics
      .filter((t): t is string => typeof t === "string" && t.trim().length > 2)
      .map((t) => {
        const lower = t.trim().toLowerCase();
        const found = ERASMUS_PROJECT_TOPICS.find(
          (opt) =>
            opt.id === lower ||
            opt.labelEn.toLowerCase() === lower ||
            opt.labelTr.toLowerCase() === lower
        );
        return found ? found.labelEn : t.trim().slice(0, 120);
      })
      .slice(0, 3);
    if (topics.length > 0) patch.selectedTopics = topics;
  }

  if (typeof raw.selectedLumpSumEur === "number" && Number.isFinite(raw.selectedLumpSumEur)) {
    const tiers = spec.lumpSumTiersEur || [];
    if (tiers.length > 0) {
      const closest = tiers.reduce((prev, curr) =>
        Math.abs(curr - (raw.selectedLumpSumEur as number)) <
        Math.abs(prev - (raw.selectedLumpSumEur as number))
          ? curr
          : prev
      );
      patch.selectedLumpSumEur = closest;
    } else if (raw.selectedLumpSumEur > 0) {
      patch.selectedLumpSumEur = Math.round(raw.selectedLumpSumEur);
    }
  }

  // backgroundProfile
  if (raw.backgroundProfile && typeof raw.backgroundProfile === "object") {
    const bp = raw.backgroundProfile as Record<string, unknown>;
    const cleanedBp: OfficialBackgroundProfile = {
      ...DEFAULT_BACKGROUND_PROFILE,
      isPublicBody:
        typeof bp.isPublicBody === "boolean"
          ? bp.isPublicBody
          : DEFAULT_BACKGROUND_PROFILE.isPublicBody,
      isNonProfit:
        typeof bp.isNonProfit === "boolean"
          ? bp.isNonProfit
          : DEFAULT_BACKGROUND_PROFILE.isNonProfit,
      organisationType:
        safeString(bp.organisationType, 180) ||
        DEFAULT_BACKGROUND_PROFILE.organisationType,
      mainActivitiesAndProgrammes: safeString(bp.mainActivitiesAndProgrammes, 3000),
      learnerProfilesAndFewerOpportunities: safeString(
        bp.learnerProfilesAndFewerOpportunities,
        3000
      ),
      yearsOfExperience: safeInt(bp.yearsOfExperience, 0, 200, 0),
      numberOfLearners: safeInt(bp.numberOfLearners, 0, 100000, 0),
      numberOfTeachingStaff: safeInt(bp.numberOfTeachingStaff, 0, 20000, 0),
      numberOfNonTeachingStaff: safeInt(bp.numberOfNonTeachingStaff, 0, 20000, 0),
      isNewcomer: Boolean(bp.isNewcomer),
      isLessExperienced:
        typeof bp.isLessExperienced === "boolean" ? bp.isLessExperienced : true,
      isFirstTimeApplicant: Boolean(bp.isFirstTimeApplicant),
      pastParticipationComments: safeString(bp.pastParticipationComments, 2000),
    };
    const hasBpContent =
      Boolean(cleanedBp.mainActivitiesAndProgrammes) ||
      Boolean(cleanedBp.learnerProfilesAndFewerOpportunities) ||
      Boolean(cleanedBp.pastParticipationComments) ||
      cleanedBp.numberOfLearners > 0 ||
      cleanedBp.numberOfTeachingStaff > 0;
    if (hasBpContent) {
      patch.backgroundProfile = cleanedBp;
    }
  }

  // objectiveItems
  if (Array.isArray(raw.objectiveItems)) {
    const items: OfficialObjectiveItem[] = raw.objectiveItems
      .map((item, idx): OfficialObjectiveItem | null => {
        if (!item || typeof item !== "object") return null;
        const o = item as Record<string, unknown>;
        const title = safeString(o.title, 250);
        const explanation = safeString(o.explanation, 3000);
        const measuringSuccess = safeString(o.measuringSuccess, 3000);
        if (!title && !explanation) return null;
        return {
          id: safeString(o.id, 40) || `obj-imp-${idx + 1}`,
          title: title || `Hedef ${idx + 1}`,
          explanation,
          measuringSuccess,
        };
      })
      .filter((x): x is OfficialObjectiveItem => x !== null)
      .slice(0, 10);
    if (items.length > 0) patch.objectiveItems = items;
  }

  // followUp
  if (raw.followUp && typeof raw.followUp === "object") {
    const fu = raw.followUp as Record<string, unknown>;
    const cleanedFu: OfficialFollowUpAnswers = {
      basicPrinciplesContribution: safeString(fu.basicPrinciplesContribution, 3000),
      projectTeamAndDivisionOfTasks: safeString(fu.projectTeamAndDivisionOfTasks, 3000),
      integrationIntoRegularWork: safeString(fu.integrationIntoRegularWork, 3000),
      shareWithinOrganisation: safeString(fu.shareWithinOrganisation, 3000),
      shareWithOtherOrgsAndPublic: safeString(fu.shareWithOtherOrgsAndPublic, 3000),
      publiclyAcknowledgeEuFunding: safeString(fu.publiclyAcknowledgeEuFunding, 3000),
    };
    if (Object.values(cleanedFu).some(Boolean)) {
      patch.followUp = cleanedFu;
    }
  }

  // summaryParts
  if (raw.summaryParts && typeof raw.summaryParts === "object") {
    const sp = raw.summaryParts as Record<string, unknown>;
    const cleanedSp: OfficialSummaryParts = {
      backgroundTr: safeString(sp.backgroundTr, 2000),
      backgroundEn: safeString(sp.backgroundEn, 2000),
      objectivesTr: safeString(sp.objectivesTr, 2000),
      objectivesEn: safeString(sp.objectivesEn, 2000),
      resultsTr: safeString(sp.resultsTr, 2000),
      resultsEn: safeString(sp.resultsEn, 2000),
    };
    if (Object.values(cleanedSp).some(Boolean)) {
      patch.summaryParts = cleanedSp;
    }
  }

  // partners (ONLY real extracted OIDs — never fabricated!)
  if (Array.isArray(raw.partners)) {
    const allowOidCheckText = rawSourceText.length >= 20 ? rawSourceText : undefined;
    const partners: DraftPartnerEntry[] = raw.partners
      .map((item, idx): DraftPartnerEntry | null => {
        if (!item || typeof item !== "object") return null;
        const p = item as Record<string, unknown>;
        const orgName = safeString(p.orgName, 200);
        const oid = cleanOid(p.oid, allowOidCheckText);
        const countryIso2 = normalizeCountryIso2(p.countryIso2) || (idx === 0 ? "TR" : "");
        if (!orgName && !oid) return null;
        const roleRaw = safeString(p.role, 40);
        const role: DraftPartnerEntry["role"] =
          roleRaw === "applicant_coordinator" ||
          roleRaw === "full_partner" ||
          roleRaw === "hosting_partner"
            ? roleRaw
            : idx === 0
            ? "applicant_coordinator"
            : isKa1MobilityAction(actionCode)
            ? "hosting_partner"
            : "full_partner";
        return {
          id: safeString(p.id, 40) || `partner-imp-${idx + 1}`,
          orgName: orgName || `Kurum ${idx + 1}`,
          oid,
          countryIso2: countryIso2 || "TR",
          city: safeString(p.city, 100),
          role,
          assignedResponsibility: safeString(p.assignedResponsibility, 500),
        };
      })
      .filter((x): x is DraftPartnerEntry => x !== null)
      .slice(0, 12);
    if (partners.length > 0) patch.partners = partners;
  }

  // workPackages
  if (Array.isArray(raw.workPackages)) {
    const wps: DraftWorkPackageEntry[] = raw.workPackages
      .map((item, idx): DraftWorkPackageEntry | null => {
        if (!item || typeof item !== "object") return null;
        const w = item as Record<string, unknown>;
        const title = safeString(w.title, 200);
        const code = safeString(w.code, 20) || `WP${idx + 1}`;
        if (!title) return null;
        const maxM = patch.durationMonths || defaultDuration;
        const startMonth = safeInt(w.startMonth, 1, maxM, 1);
        const endMonth = safeInt(w.endMonth, startMonth, maxM, maxM);
        return {
          id: safeString(w.id, 40) || `wp-imp-${idx + 1}`,
          code,
          title,
          leadCountryIso2: normalizeCountryIso2(w.leadCountryIso2) || "TR",
          startMonth,
          endMonth,
          indicators: safeString(w.indicators, 500),
          allocatedSharePercent: safeInt(w.allocatedSharePercent, 0, 100, 0),
        };
      })
      .filter((x): x is DraftWorkPackageEntry => x !== null)
      .slice(0, 10);
    if (wps.length > 0) patch.workPackages = wps;
  }

  // mobilityFlows
  if (Array.isArray(raw.mobilityFlows)) {
    const validActTypes: Ka1ActivityTypeId[] = [
      "job_shadowing",
      "courses_training",
      "teaching_assignments",
      "group_mobility_learners",
      "individual_mobility_learners",
      "invited_experts",
      "hosting_teachers_in_training",
    ];
    const flows: OfficialMobilityFlow[] = raw.mobilityFlows
      .map((item, idx): OfficialMobilityFlow | null => {
        if (!item || typeof item !== "object") return null;
        const f = item as Record<string, unknown>;
        const actRaw = safeString(f.activityType, 40) as Ka1ActivityTypeId;
        const activityType: Ka1ActivityTypeId = validActTypes.includes(actRaw)
          ? actRaw
          : "job_shadowing";
        const flowCode = safeString(f.flowCode, 20) || `FLOW-0${idx + 1}`;
        const dest = normalizeCountryIso2(f.destinationCountryIso2);
        const pax = safeInt(f.participantsCount, 0, 200, 0);
        const days = safeInt(f.durationDays, 0, 365, 0);
        const content = safeString(f.plannedContentAndProfiles, 2000);
        if (!dest && pax === 0 && !content) return null;
        return {
          id: safeString(f.id, 40) || `flow-imp-${idx + 1}`,
          flowCode,
          activityType,
          destinationCountryIso2: dest || "DE",
          participantsCount: pax,
          durationDays: days,
          travelDays: safeInt(f.travelDays, 0, 6, 2),
          accompanyingPersonsCount: safeInt(f.accompanyingPersonsCount, 0, 20, 0),
          accompanyingDurationDays: safeInt(f.accompanyingDurationDays, 0, 365, 0),
          fewerOpportunitiesCount: safeInt(f.fewerOpportunitiesCount, 0, pax || 200, 0),
          blendedMobility: Boolean(f.blendedMobility),
          greenTravel: Boolean(f.greenTravel),
          nonTeachingStaffCount: safeInt(f.nonTeachingStaffCount, 0, 50, 0),
          travelDistanceBandId: safeString(f.travelDistanceBandId, 20) || "500-1999",
          dailyIndividualRateEur: safeInt(f.dailyIndividualRateEur, 0, 300, 0),
          language: safeString(f.language, 40) || "English",
          olsAvailableCount: safeInt(f.olsAvailableCount, 0, pax || 200, 0),
          preparatoryVisitParticipants: safeInt(f.preparatoryVisitParticipants, 0, 3, 0),
          courseDaysPerParticipant: safeInt(f.courseDaysPerParticipant, 0, 30, 0),
          inclusionSupportParticipantsEur: safeInt(f.inclusionSupportParticipantsEur, 0, 100000, 0),
          inclusionSupportParticipantsNote: safeString(f.inclusionSupportParticipantsNote, 400),
          exceptionalExpensiveTravel: Boolean(f.exceptionalExpensiveTravel),
          plannedContentAndProfiles: content,
          expectedLearningOutcomes: safeString(f.expectedLearningOutcomes, 1500),
          learningOutcomesEvaluation: safeString(f.learningOutcomesEvaluation, 1500),
          linkedObjectiveIds: Array.isArray(f.linkedObjectiveIds)
            ? f.linkedObjectiveIds.filter((x): x is string => typeof x === "string").slice(0, 6)
            : [],
          hostingOrgSearchAndProfile: safeString(f.hostingOrgSearchAndProfile, 1500),
        };
      })
      .filter((x): x is OfficialMobilityFlow => x !== null)
      .slice(0, 12);
    if (flows.length > 0) patch.mobilityFlows = flows;
  }

  return patch;
}

function makeExcerpt(text: string, maxLen = 180): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen).trimEnd()}…`;
}

/**
 * Produces accurate `sectionReports` for all 10 official ErasMoveL / EU Webform steps.
 */
export function buildSectionReports(
  draftPatch: Partial<ProjectPreparationDraft>,
  actionCode: ActionCode,
  callYear: CallYear,
  sourceHints?: Partial<Record<FormSectionKey, string>>
): ImportedSectionReport[] {
  const steps = getFormStepsForAction(actionCode, callYear);

  return steps.map((step): ImportedSectionReport => {
    let combined = "";
    let defaultHint = "Belgede doğrudan eşleşen bölüm bulunamadı.";

    switch (step.key) {
      case "call_context": {
        const parts = [
          draftPatch.title ? `Başlık: ${draftPatch.title}` : "",
          draftPatch.titleEn ? `EN: ${draftPatch.titleEn}` : "",
          draftPatch.acronym ? `Kısaltma: ${draftPatch.acronym}` : "",
          draftPatch.durationMonths ? `Süre: ${draftPatch.durationMonths} ay` : "",
          draftPatch.nationalAgencyCode ? `NA: ${draftPatch.nationalAgencyCode}` : "",
          draftPatch.accreditationCode ? `Akreditasyon: ${draftPatch.accreditationCode}` : "",
          draftPatch.startDate ? `Başlangıç: ${draftPatch.startDate}` : "",
        ].filter(Boolean);
        combined = parts.join(" · ");
        if (combined) defaultHint = "Context / Proje künyesi ve başlık alanlarından çıkarıldı.";
        break;
      }
      case "partnership_tasks": {
        const partnerText = (draftPatch.partners || [])
          .map(
            (p) =>
              `${p.orgName}${p.oid ? ` (${p.oid})` : ""} [${p.countryIso2}]${
                p.assignedResponsibility ? ` — ${p.assignedResponsibility}` : ""
              }`
          )
          .join("; ");
        combined = [partnerText, draftPatch.cooperationGovernance || ""]
          .filter(Boolean)
          .join("\n");
        if (combined) defaultHint = "Katılımcı kuruluş, OID ve ortaklık bilgilerinden çıkarıldı.";
        break;
      }
      case "needs_target_groups": {
        const bp = draftPatch.backgroundProfile;
        const bpText = bp
          ? [
              bp.mainActivitiesAndProgrammes,
              bp.learnerProfilesAndFewerOpportunities,
              bp.pastParticipationComments,
              bp.numberOfLearners || bp.numberOfTeachingStaff
                ? `Öğrenici: ${bp.numberOfLearners}, Eğitici: ${bp.numberOfTeachingStaff}, Diğer: ${bp.numberOfNonTeachingStaff}`
                : "",
            ]
              .filter(Boolean)
              .join("\n")
          : "";
        combined = [
          draftPatch.applicantProfileAndExperience || "",
          bpText,
          draftPatch.evidenceBaseline || "",
          draftPatch.participantProfile || "",
          draftPatch.barriersAndInclusion || "",
          draftPatch.consultedStakeholders || "",
        ]
          .filter(Boolean)
          .join("\n");
        if (combined) defaultHint = "Background / Kurum profili ve hedef grup bölümünden çıkarıldı.";
        break;
      }
      case "relevance_eu_value": {
        const objItemsText = (draftPatch.objectiveItems || [])
          .map(
            (o, i) =>
              `Hedef ${i + 1}: ${o.title}${o.explanation ? ` — ${o.explanation}` : ""}${
                o.measuringSuccess ? ` (Ölçüm: ${o.measuringSuccess})` : ""
              }`
          )
          .join("\n");
        const topicsText =
          draftPatch.selectedTopics && draftPatch.selectedTopics.length > 0
            ? `Konular: ${draftPatch.selectedTopics.join(", ")}`
            : "";
        combined = [
          draftPatch.needsAnalysis || "",
          objItemsText,
          topicsText,
          draftPatch.priorityAlignment || "",
          draftPatch.europeanAddedValue || "",
        ]
          .filter(Boolean)
          .join("\n");
        if (combined) defaultHint = "İhtiyaçlar, Objective listesi, konular ve önceliklerden çıkarıldı.";
        break;
      }
      case "activities_work_packages": {
        const wpText = (draftPatch.workPackages || [])
          .map((w) => `${w.code}: ${w.title} (Ay ${w.startMonth}-${w.endMonth})`)
          .join("\n");
        const flowText = (draftPatch.mobilityFlows || [])
          .map(
            (f) =>
              `${f.flowCode} → ${f.destinationCountryIso2} (${f.participantsCount} kişi, ${f.durationDays} gün) ${f.plannedContentAndProfiles}`
          )
          .join("\n");
        combined = [draftPatch.activitiesAndMethodology || "", wpText, flowText]
          .filter(Boolean)
          .join("\n");
        if (combined) defaultHint = "Activities, iş paketleri (WP) veya hareketlilik akışlarından çıkarıldı.";
        break;
      }
      case "budget_mobility": {
        const lump =
          draftPatch.selectedLumpSumEur && draftPatch.selectedLumpSumEur > 0
            ? `Seçilen Götürü Hibe: ${draftPatch.selectedLumpSumEur.toLocaleString("tr-TR")} EUR`
            : "";
        combined = [lump, draftPatch.budgetJustification || "", draftPatch.specialCostsAndInclusionSupport || ""]
          .filter(Boolean)
          .join("\n");
        if (combined) defaultHint = "Bütçe, birim maliyet veya götürü hibe bölümünden çıkarıldı.";
        break;
      }
      case "risk_safety_inclusion": {
        combined = [
          draftPatch.riskMitigation || "",
          draftPatch.safeguardingAndDataProtection || "",
          draftPatch.greenAndDigitalPractices || "",
        ]
          .filter(Boolean)
          .join("\n");
        if (combined) defaultHint = "Kalite standartları, risk, güvenlik ve yeşil/dijital ilkelerden çıkarıldı.";
        break;
      }
      case "impact_dissemination": {
        const fu = draftPatch.followUp;
        const fuText = fu
          ? [
              fu.basicPrinciplesContribution,
              fu.projectTeamAndDivisionOfTasks,
              fu.integrationIntoRegularWork,
              fu.shareWithinOrganisation,
              fu.shareWithOtherOrgsAndPublic,
              fu.publiclyAcknowledgeEuFunding,
            ]
              .filter(Boolean)
              .join("\n")
          : "";
        combined = [
          fuText,
          draftPatch.evaluationRecognition || "",
          draftPatch.disseminationPlan || "",
          draftPatch.sustainabilityPlan || "",
        ]
          .filter(Boolean)
          .join("\n");
        if (combined) defaultHint = "Follow-up, etki, yaygınlaştırma ve sürdürülebilirlik bölümünden çıkarıldı.";
        break;
      }
      case "summary_smart_objectives": {
        const sp = draftPatch.summaryParts;
        const spText = sp
          ? [
              sp.backgroundTr,
              sp.objectivesTr,
              sp.resultsTr,
              sp.backgroundEn,
              sp.objectivesEn,
              sp.resultsEn,
            ]
              .filter(Boolean)
              .join("\n")
          : "";
        combined = [
          spText,
          draftPatch.summary || "",
          draftPatch.summaryEn || "",
          draftPatch.objectives || "",
          draftPatch.smartIndicators || "",
        ]
          .filter(Boolean)
          .join("\n");
        if (combined) defaultHint = "Project Summary ve SMART hedef özetinden çıkarıldı.";
        break;
      }
      case "checklist_consolidation": {
        // Only fill if source explicitly mentioned annexes / declaration / mandates
        const hint = sourceHints?.checklist_consolidation;
        if (hint && hint.startsWith("Belge:")) {
          combined = hint.replace(/^Belge:\s*/, "");
          defaultHint = "Belgede ekler / doğruluk beyanı / onay listesi ifadeleri tespit edildi.";
        }
        break;
      }
    }

    const trimmed = combined.trim();
    return {
      stepKey: step.key,
      titleTr: step.titleTr,
      filled: trimmed.length >= 12,
      charCount: trimmed.length,
      excerptTr: makeExcerpt(trimmed),
      sourceHintTr: sourceHints?.[step.key] || defaultHint,
    };
  });
}

// --- Deterministic Turkish & English Heading / Keyword Classifier ---

type SectionBucketKey = FormSectionKey | "preamble";

const HEADING_RULES: { key: SectionBucketKey; pattern: RegExp }[] = [
  {
    key: "summary_smart_objectives",
    pattern:
      /^(?:project\s+summary|proje\s+özeti|executive\s+summary|yönetici\s+özeti|summary\s*(?:&|and)?\s*abstract|summary|özet|abstract)(?=$|[\s:.,;\-–—/(])/,
  },
  {
    key: "call_context",
    pattern:
      /^(?:context|bağlam|çağrı\s+bilgileri|call\s+context|project\s+details|project\s+information|proje\s+bilgileri|proje\s+künyesi|genel\s+bilgiler|general\s+information)(?=$|[\s:.,;\-–—/(])/,
  },
  {
    key: "partnership_tasks",
    pattern:
      /^(?:participating\s+organisations?|applicant\s+organisation|katılımcı\s+kuruluş[a-zçğıöşü]*|katılımcı\s+kurum[a-zçğıöşü]*|ortak[a-zçğıöşü]*|partners?|partnership|consortium|konsorsiyum|hosting\s+organisations?)(?=$|[\s:.,;\-–—/(])/,
  },
  {
    key: "needs_target_groups",
    pattern:
      /^(?:background|who\s+are\s+you|organisation\s+profile|kurum\s+profili|kurumsal\s+arka\s+plan|kurum\s+hakkında|arka\s+plan|past\s+participation|geçmiş\s+katılım|hedef\s+grup[a-zçğıöşü]*|target\s+groups?|needs\s+analysis|ihtiyaç\s+analizi)(?=$|[\s:.,;\-–—/(])/,
  },
  {
    key: "relevance_eu_value",
    pattern:
      /^(?:project\s+objectives?|list\s+of\s+objectives|proje\s+hedefleri|proje\s+amaçları|objectives?|amaçlar[a-zçğıöşü]*|hedefler[a-zçğıöşü]*|relevance|ilgililik|european\s+added\s+value|avrupa\s+katma\s+değeri|priorities|öncelikler|topics?|konular|needs\s+and\s+challenges|ihtiyaçlar\s+ve\s+zorluklar)(?=$|[\s:.,;\-–—/(])/,
  },
  {
    key: "activities_work_packages",
    pattern:
      /^(?:activities|faaliyetler|etkinlikler|work\s+packages?|iş\s+paket[a-zçğıöşü]*|methodology|metodoloji|uygulama\s+yöntemi|mobility\s+flows?|hareketlilik\s+akış[a-zçğıöşü]*|implementation|uygulama\s+planı|wp\s*\d+)(?=$|[\s:.,;\-–—/(])/,
  },
  {
    key: "budget_mobility",
    pattern:
      /^(?:budget\s+summary|budget|bütçe\s+özeti|bütçe|hibe\s+planı|grant\s+summary|financial|finansal|maliyet|unit\s+cost|birim\s+maliyet|lump\s+sum|götürü\s+hibe|exceptional\s+costs|istisnai\s+gider)(?=$|[\s:.,;\-–—/(])/,
  },
  {
    key: "risk_safety_inclusion",
    pattern:
      /^(?:quality\s+standards?|erasmus\s+quality|kalite\s+standart[a-zçğıöşü]*|risk\s+management|risk\s+yönetimi|risk\s+mitigation|riskler|safety|safeguarding|güvenlik|data\s+protection|veri\s+koruma|kvkk|gdpr|inclusion\s+plan|kapsayıcılık\s+planı|green\s+(?:and|&)\s+digital|yeşil\s+ve\s+dijital)(?=$|[\s:.,;\-–—/(])/,
  },
  {
    key: "impact_dissemination",
    pattern:
      /^(?:follow[\s\-]?up|izleme\s+ve\s+takip|impact|etki|dissemination|yaygınlaştırma|sustainability|sürdürülebilirlik|evaluation|değerlendirme|sharing\s+results|sonuçların\s+paylaşımı|recognition|tanınma|project\s+team|proje\s+ekibi)(?=$|[\s:.,;\-–—/(])/,
  },
  {
    key: "checklist_consolidation",
    pattern:
      /^(?:annexes|ekler|application\s+conditions|başvuru\s+koşulları|declaration\s+on\s+honour|doğruluk\s+beyanı|pre[\s\-]?submission\s+checklist|checklist|kontrol\s+listesi|mandates?|yetki\s+belge[a-zçğıöşü]*)(?=$|[\s:.,;\-–—/(])/,
  },
];

function classifyHeadingLine(line: string): SectionBucketKey | null {
  const cleaned = line
    .replace(/^#{1,6}\s*/, "")
    .replace(/^\*{1,2}|\*{1,2}$/g, "")
    .replace(/^\d{1,2}(?:\.\d{1,2})?[.)\s\-–—]+/, "")
    .replace(/[:\-–—]+$/, "")
    .trim();

  if (!cleaned || cleaned.length > 90) return null;
  const lowerTr = normTr(cleaned);
  const lowerEn = cleaned.toLowerCase().replace(/i\u0307/g, "i");
  for (const rule of HEADING_RULES) {
    if (rule.pattern.test(lowerTr) || rule.pattern.test(lowerEn)) return rule.key;
  }
  return null;
}

function splitIntoBuckets(text: string): Record<SectionBucketKey, string[]> {
  const buckets: Record<SectionBucketKey, string[]> = {
    preamble: [],
    call_context: [],
    partnership_tasks: [],
    needs_target_groups: [],
    relevance_eu_value: [],
    activities_work_packages: [],
    budget_mobility: [],
    risk_safety_inclusion: [],
    impact_dissemination: [],
    summary_smart_objectives: [],
    checklist_consolidation: [],
  };

  let currentBucket: SectionBucketKey = "preamble";
  const lines = text.split("\n");

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Detect clean standalone headings (markdown #, short title line, numbered heading)
    const isLikelyHeading =
      /^#{1,6}\s+/.test(line) ||
      (line.length <= 85 && !/[.!?]$/.test(line)) ||
      /^\d{1,2}[.)]\s+[A-ZÇĞİÖŞÜ]/.test(line);

    if (isLikelyHeading) {
      const matched = classifyHeadingLine(line);
      if (matched) {
        currentBucket = matched;
        // Keep the line only if it contains inline content after ':'
        const colonIdx = line.indexOf(":");
        if (colonIdx !== -1 && colonIdx < 50 && line.slice(colonIdx + 1).trim().length > 10) {
          buckets[currentBucket].push(line.slice(colonIdx + 1).trim());
        }
        continue;
      }
    }

    buckets[currentBucket].push(line);
  }

  return buckets;
}

function extractLabeledValue(text: string, patterns: RegExp[]): string {
  for (const re of patterns) {
    const match = text.match(re);
    if (match && match[1]) {
      const val = match[1].trim().replace(/^["'“”]+|["'“”]+$/g, "");
      if (val.length >= 2) return val;
    }
  }
  return "";
}

function extractObjectivesFromText(text: string): OfficialObjectiveItem[] {
  const items: OfficialObjectiveItem[] = [];
  const objRegex =
    /(?:^|\n)\s*(?:objective|hedef|amaç)\s*(\d+)\s*[:.\-–—]\s*([^\n]+)(?:\n([\s\S]*?))?(?=(?:\n\s*(?:objective|hedef|amaç)\s*\d+\s*[:.\-–—])|$)/gi;
  let m: RegExpExecArray | null;
  while ((m = objRegex.exec(text)) !== null && items.length < 10) {
    const title = m[2].trim().slice(0, 250);
    const body = (m[3] || "").trim();
    let explanation = body;
    let measuringSuccess = "";
    const measureMatch = body.match(
      /(?:measuring\s+success|başarı\s+ölçüm[a-zçğıöşü]*|gösterge[a-zçğıöşü]*|[iİ]ndicators?|ölçüt[a-zçğıöşü]*)\s*[:\-–—]\s*([\s\S]+)/i
    );
    if (measureMatch) {
      measuringSuccess = measureMatch[1].trim().slice(0, 2000);
      explanation = body.slice(0, measureMatch.index).trim();
    }
    if (title) {
      items.push({
        id: `obj-imp-${items.length + 1}`,
        title,
        explanation: explanation.slice(0, 3000),
        measuringSuccess,
      });
    }
  }
  return items;
}

function extractWorkPackagesFromText(
  text: string,
  maxMonths: number
): DraftWorkPackageEntry[] {
  const wps: DraftWorkPackageEntry[] = [];
  const wpRegex =
    /(?:^|\n)\s*(WP\s*\d+|[iİ]ş\s+Paketi\s*\d+|Work\s+Package\s*\d+)\s*[:.\-–—]?\s*([^\n]+)/gi;
  let m: RegExpExecArray | null;
  const seen = new Set<string>();
  while ((m = wpRegex.exec(text)) !== null && wps.length < 8) {
    const rawCode = m[1].replace(/\s+/g, "").toUpperCase();
    const numMatch = rawCode.match(/(\d+)/);
    const code = numMatch ? `WP${numMatch[1]}` : `WP${wps.length + 1}`;
    if (seen.has(code)) continue;
    seen.add(code);

    const rest = m[2].trim();
    const monthMatch = rest.match(/(\d{1,2})\s*[-–—]\s*(\d{1,2})/);
    const startMonth = monthMatch
      ? Math.max(1, Math.min(maxMonths, Number(monthMatch[1])))
      : 1;
    const endMonth = monthMatch
      ? Math.max(startMonth, Math.min(maxMonths, Number(monthMatch[2])))
      : maxMonths;

    wps.push({
      id: `wp-imp-${wps.length + 1}`,
      code,
      title: rest.slice(0, 180),
      leadCountryIso2: "TR",
      startMonth,
      endMonth,
      indicators: "",
      allocatedSharePercent: 0,
    });
  }
  return wps;
}

function extractPartnersFromText(
  partnerSectionText: string,
  fullText: string,
  actionCode: ActionCode
): DraftPartnerEntry[] {
  const partners: DraftPartnerEntry[] = [];
  const source = partnerSectionText.trim() || fullText;
  const lines = source.split("\n");
  const seenOids = new Set<string>();
  const isKa1 = isKa1MobilityAction(actionCode);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const oidMatch = line.match(/\b(E\d{8})\b/i);
    if (!oidMatch) continue;
    const oid = oidMatch[1].toUpperCase();
    if (PLACEHOLDER_OIDS.has(oid) || seenOids.has(oid)) continue;
    seenOids.add(oid);

    // Strip OID and clean org name
    const beforeOid = line.slice(0, oidMatch.index).replace(/[|\-,;:(\s]+$/, "").trim();
    const afterOid = line.slice((oidMatch.index || 0) + oid.length).trim();
    const cleanedName = (beforeOid || afterOid)
      .replace(/^(?:oid|applicant|başvuru sah[iİ]b[iİ]|kurum|partner|ortak)\s*[:\-]?\s*/i, "")
      .replace(/[|]/g, " ")
      .trim()
      .slice(0, 180);

    const countryIso2 =
      normalizeCountryIso2(line) ||
      (partners.length === 0 ? "TR" : "");

    const role: DraftPartnerEntry["role"] =
      partners.length === 0
        ? "applicant_coordinator"
        : isKa1
        ? "hosting_partner"
        : "full_partner";

    partners.push({
      id: `partner-imp-${partners.length + 1}`,
      orgName: cleanedName || `Kurum (${oid})`,
      oid,
      countryIso2: countryIso2 || "TR",
      city: "",
      role,
      assignedResponsibility: "",
    });
  }

  // Fallback: detect applicant org name even without OID (do NOT fabricate OID!)
  if (partners.length === 0) {
    const orgName = extractLabeledValue(source, [
      /(?:organisation\s+name|applicant\s+organisation|kurum\s+ad[ıI]|başvuru\s+sah[iİ]b[iİ]\s+kurum|koordinatör\s+kurum)\s*[:\-]\s*([^\n]{3,160})/i,
    ]);
    if (orgName) {
      const countryIso2 = normalizeCountryIso2(source) || "TR";
      partners.push({
        id: "partner-imp-1",
        orgName: orgName.slice(0, 180),
        oid: "",
        countryIso2,
        city: "",
        role: "applicant_coordinator",
        assignedResponsibility: "",
      });
    }
  }

  return partners.slice(0, 10);
}

function extractMobilityFlowsFromText(
  text: string,
  actionCode: ActionCode
): OfficialMobilityFlow[] {
  if (!isKa1MobilityAction(actionCode)) return [];
  const flows: OfficialMobilityFlow[] = [];
  const flowRegex =
    /\b(JOBSH|COURS|GRP|IND|TEACH|EXP|HOST)-?0?(\d+)\b([^\n]{0,220})/gi;
  const seen = new Set<string>();
  let m: RegExpExecArray | null;

  const prefixToType: Record<string, Ka1ActivityTypeId> = {
    JOBSH: "job_shadowing",
    COURS: "courses_training",
    GRP: "group_mobility_learners",
    IND: "individual_mobility_learners",
    TEACH: "teaching_assignments",
    EXP: "invited_experts",
    HOST: "hosting_teachers_in_training",
  };

  while ((m = flowRegex.exec(text)) !== null && flows.length < 8) {
    const prefix = m[1].toUpperCase();
    const num = m[2].padStart(2, "0");
    const flowCode = `${prefix}-${num}`;
    if (seen.has(flowCode)) continue;
    seen.add(flowCode);

    const context = m[3] || "";
    const paxMatch = context.match(/(\d{1,3})\s*(?:katılımcı|öğrenci|öğretmen|personel|participants?|learners?|staff|kişi)/i);
    const daysMatch = context.match(/(\d{1,3})\s*(?:gün|days?)/i);
    const dest = normalizeCountryIso2(context) || "";

    flows.push({
      id: `flow-imp-${flows.length + 1}`,
      flowCode,
      activityType: prefixToType[prefix] || "job_shadowing",
      destinationCountryIso2: dest || "DE",
      participantsCount: paxMatch ? Math.min(200, Number(paxMatch[1])) : 0,
      durationDays: daysMatch ? Math.min(365, Number(daysMatch[1])) : 0,
      travelDays: 2,
      accompanyingPersonsCount: 0,
      accompanyingDurationDays: 0,
      fewerOpportunitiesCount: 0,
      blendedMobility: /blended|karma/i.test(context),
      greenTravel: /green\s*travel|yeşil\s*seyahat/i.test(context),
      nonTeachingStaffCount: 0,
      travelDistanceBandId: "500-1999",
      dailyIndividualRateEur: 0,
      language: "English",
      olsAvailableCount: 0,
      preparatoryVisitParticipants: 0,
      courseDaysPerParticipant: 0,
      inclusionSupportParticipantsEur: 0,
      inclusionSupportParticipantsNote: "",
      exceptionalExpensiveTravel: false,
      plannedContentAndProfiles: context.replace(/^[:|\-\s]+/, "").trim().slice(0, 800),
      expectedLearningOutcomes: "",
      learningOutcomesEvaluation: "",
      linkedObjectiveIds: [],
      hostingOrgSearchAndProfile: "",
    });
  }

  return flows;
}

/**
 * Strong deterministic Turkish/English heading & keyword parser that distributes
 * raw document text across all 10 official ErasMoveL / EU Webform stages.
 */
export function parseRawProjectTextToDraft(
  rawText: string,
  options?: {
    fileName?: string;
    preferredActionCode?: string;
    preferredCallYear?: number | string;
    initialWarnings?: string[];
  }
): ProjectImportResponse {
  const fileName = options?.fileName || "pasted-project.txt";
  const warnings: string[] = [...(options?.initialWarnings || [])];
  const text = normalizeText(rawText || "");
  const detectedActionCode = detectActionCode(text, options?.preferredActionCode);
  const detectedCallYear = detectCallYear(text, options?.preferredCallYear);
  const spec = getActionRuleSpec(detectedActionCode, detectedCallYear);
  const isKa1 = isKa1MobilityAction(detectedActionCode);

  const buckets = splitIntoBuckets(text);
  const joinBucket = (k: SectionBucketKey) => buckets[k].join("\n").trim();

  const contextText = joinBucket("call_context");
  const partnerText = joinBucket("partnership_tasks");
  const backgroundText = joinBucket("needs_target_groups");
  const objectivesText = joinBucket("relevance_eu_value");
  const activitiesText = joinBucket("activities_work_packages");
  const budgetText = joinBucket("budget_mobility");
  const qualityText = joinBucket("risk_safety_inclusion");
  const followUpText = joinBucket("impact_dissemination");
  const summaryText = joinBucket("summary_smart_objectives");
  const annexesText = joinBucket("checklist_consolidation");

  // --- 1. Call Context ---
  const explicitTitle = extractLabeledValue(text, [
    /(?:project\s+title|proje\s+başlığı|başlık)\s*[:\-]\s*([^\n]{5,245})/i,
  ]);
  const explicitTitleEn = extractLabeledValue(text, [
    /(?:project\s+title\s+in\s+english|english\s+title|[iİ]ngilizce\s+başlık|title\s+in\s+english)\s*[:\-]\s*([^\n]{5,245})/i,
  ]);
  const firstHeadingLine =
    (text.split("\n").find((l) => {
      const c = l.replace(/^#+\s*/, "").trim();
      return c.length >= 10 && c.length <= 180 && !classifyHeadingLine(c);
    }) || "")
      .replace(/^#+\s*/, "")
      .trim();

  const detectedTitle = (explicitTitle || firstHeadingLine || fileName.replace(/\.[^.]+$/, ""))
    .trim()
    .slice(0, 250);

  const detectedAcronym = extractLabeledValue(text, [
    /(?:project\s+acronym|proje\s+kısaltması|acronym|kısaltma)\s*[:\-]\s*([A-Za-z0-9\-_]{2,24})/i,
  ]);

  const durMatch = text.match(
    /(?:duration|proje\s+süresi|süre)\s*[:\-]?\s*(\d{1,2})\s*(?:months?|ay)?/i
  ) || text.match(/\b(\d{1,2})\s*(?:months?|ay)\b/i);
  const defaultDuration = Math.min(
    spec.durationMonths.max,
    Math.max(spec.durationMonths.min, 12)
  );
  const durationMonths = durMatch
    ? Math.max(3, Math.min(36, Number(durMatch[1])))
    : defaultDuration;

  const naMatch = text.match(/\b((?:TR|DE|ES|IT|FR|PL|PT|NL|BE|AT|SE|FI|DK|NO|IS|LI|EL|RO|BG|HU|CZ|SK|SI|HR|EE|LV|LT|IE|CY|MT|LU|MK|RS)0[1-9])\b/);
  const accredMatch = text.match(/\b20\d{2}-\d-[A-Z]{2}\d{2}-KA120-[A-Z]{3}-\d+\b/i);
  const startDateMatch = text.match(/\b(202[6-9]-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))\b/);
  const dmYMatch = text.match(/\b(0[1-9]|[12]\d|3[01])[./](0[1-9]|1[0-2])[./](202[6-9])\b/);
  const startDate = startDateMatch
    ? startDateMatch[1]
    : dmYMatch
    ? `${dmYMatch[3]}-${dmYMatch[2]}-${dmYMatch[1]}`
    : "";

  // --- 2. Participating Organisations ---
  const partners = extractPartnersFromText(partnerText, text, detectedActionCode);
  const oidCount = partners.filter((p) => Boolean(p.oid)).length;

  // --- 3. Background ---
  const learnerCountMatch = text.match(/(?:learners?|öğrenci\s*sayısı|öğrenici\s*sayısı|toplam\s+öğrenci)\s*[:\-]?\s*(\d{1,6})/i);
  const teachingCountMatch = text.match(/(?:teaching\s+staff|öğretmen\s*sayısı|eğitici\s*sayısı|eğitim\s+personeli)\s*[:\-]?\s*(\d{1,5})/i);
  const nonTeachingMatch = text.match(/(?:non[\s\-]?teaching\s+staff|[iİ]dari\s+personel|diğer\s+personel)\s*[:\-]?\s*(\d{1,5})/i);
  const expYearsMatch = text.match(/(?:years?\s+of\s+experience|deneyim\s+yılı|(\d{1,3})\s*yıllık\s+deneyim)\s*[:\-]?\s*(\d{1,3})?/i);

  const backgroundProfile: OfficialBackgroundProfile | undefined =
    backgroundText.length >= 20 || learnerCountMatch || teachingCountMatch
      ? {
          ...DEFAULT_BACKGROUND_PROFILE,
          mainActivitiesAndProgrammes: backgroundText.slice(0, 3000),
          learnerProfilesAndFewerOpportunities: extractLabeledValue(text, [
            /(?:learner\s+profiles?|fewer\s+opportunities|daha\s+az\s+imkânlı\w*|dezavantajlı\s+grup\w*)\s*[:\-]\s*([^\n]{20,1200})/i,
          ]),
          yearsOfExperience: Number(expYearsMatch?.[1] || expYearsMatch?.[2] || 0),
          numberOfLearners: Number(learnerCountMatch?.[1] || 0),
          numberOfTeachingStaff: Number(teachingCountMatch?.[1] || 0),
          numberOfNonTeachingStaff: Number(nonTeachingMatch?.[1] || 0),
          isNewcomer: /\bnewcomer\b|yeni\s+katılımcı/i.test(backgroundText || text),
          isFirstTimeApplicant: /first[\s\-]?time\s+applicant|[iİ]lk\s+kez\s+başvur/i.test(backgroundText || text),
        }
      : undefined;

  // --- 4. Project Objectives & Topics ---
  const objectiveItems = extractObjectivesFromText(objectivesText || text);
  const selectedTopics = detectTopicsFromText(text);

  // --- 5. Activities / Work Packages ---
  const workPackages = extractWorkPackagesFromText(activitiesText || text, durationMonths);
  const mobilityFlows = extractMobilityFlowsFromText(activitiesText || text, detectedActionCode);

  // --- 6. Budget ---
  let selectedLumpSumEur: number | undefined;
  if (!isKa1 && spec.lumpSumTiersEur) {
    for (const tier of spec.lumpSumTiersEur) {
      const formatted = tier.toLocaleString("en-US").replace(",", "[.,\\s]?");
      const re = new RegExp(`\\b${formatted}\\b`, "i");
      if (re.test(budgetText || text)) {
        selectedLumpSumEur = tier;
        break;
      }
    }
  }

  // --- 8. Follow-up ---
  const followUp: OfficialFollowUpAnswers | undefined = followUpText
    ? {
        ...DEFAULT_FOLLOW_UP,
        basicPrinciplesContribution: extractLabeledValue(followUpText, [
          /(?:basic\s+principles|temel\s+ilkeler)\s*[:\-]\s*([^\n]{15,1500})/i,
        ]),
        projectTeamAndDivisionOfTasks: extractLabeledValue(followUpText, [
          /(?:project\s+team|proje\s+ekibi|görev\s+dağılımı)\s*[:\-]\s*([^\n]{15,1500})/i,
        ]),
        integrationIntoRegularWork: extractLabeledValue(followUpText, [
          /(?:integration|entegrasyon|regular\s+work|olağan\s+çalışma)\s*[:\-]\s*([^\n]{15,1500})/i,
        ]),
        shareWithinOrganisation: extractLabeledValue(followUpText, [
          /(?:within\s+.*organisation|kurum\s+içi\s+paylaşım)\s*[:\-]\s*([^\n]{15,1500})/i,
        ]),
        shareWithOtherOrgsAndPublic: extractLabeledValue(followUpText, [
          /(?:other\s+organisations|diğer\s+kurumlar|kamuoyu)\s*[:\-]\s*([^\n]{15,1500})/i,
        ]),
        publiclyAcknowledgeEuFunding: extractLabeledValue(followUpText, [
          /(?:eu\s+funding|acknowledge|ab\s+görünürlüğ|görünürlük)\s*[:\-]\s*([^\n]{15,1500})/i,
        ]),
      }
    : undefined;

  if (followUp && !Object.values(followUp).some(Boolean)) {
    followUp.integrationIntoRegularWork = followUpText.slice(0, 2000);
  }

  // --- 9. Project Summary ---
  const summaryParts: OfficialSummaryParts | undefined = summaryText
    ? {
        ...DEFAULT_SUMMARY_PARTS,
        backgroundTr: extractLabeledValue(summaryText, [
          /(?:i\.\s*background|arka\s+plan)\s*[:\-]\s*([^\n]{15,1500})/i,
        ]) || summaryText.slice(0, 1200),
        objectivesTr: extractLabeledValue(summaryText, [
          /(?:ii\.\s*objectives?|hedefler|amaçlar)\s*[:\-]\s*([^\n]{15,1500})/i,
        ]),
        resultsTr: extractLabeledValue(summaryText, [
          /(?:iii\.\s*results?|sonuçlar|beklenen\s+sonuçlar)\s*[:\-]\s*([^\n]{15,1500})/i,
        ]),
      }
    : undefined;

  // Build final draftPatch (fallback preamble cleanly if document had no headings at all)
  const needsFallbackText =
    !backgroundText && !objectivesText && !summaryText && buckets.preamble.length > 0
      ? buckets.preamble.join("\n").slice(0, 3000)
      : "";

  const draftPatch: Partial<ProjectPreparationDraft> = {
    actionCode: detectedActionCode,
    callYear: detectedCallYear,
    title: detectedTitle,
    ...(explicitTitleEn ? { titleEn: explicitTitleEn.slice(0, 250) } : {}),
    ...(detectedAcronym ? { acronym: detectedAcronym } : {}),
    durationMonths,
    ...(naMatch ? { nationalAgencyCode: naMatch[1] } : {}),
    ...(accredMatch ? { accreditationCode: accredMatch[0] } : {}),
    ...(startDate ? { startDate } : {}),
    ...(selectedTopics.length > 0
      ? { selectedTopics, priorityTheme: selectedTopics[0] }
      : {}),
    ...(partners.length > 0 ? { partners } : {}),
    ...(partnerText ? { cooperationGovernance: partnerText.slice(0, 2500) } : {}),
    ...(backgroundProfile ? { backgroundProfile } : {}),
    ...(backgroundText ? { applicantProfileAndExperience: backgroundText.slice(0, 3000) } : {}),
    ...(objectiveItems.length > 0 ? { objectiveItems } : {}),
    ...(objectivesText || needsFallbackText
      ? {
          needsAnalysis: (objectivesText || needsFallbackText).slice(0, 4000),
          objectives: (objectivesText || "").slice(0, 3000),
        }
      : {}),
    ...(activitiesText ? { activitiesAndMethodology: activitiesText.slice(0, 3500) } : {}),
    ...(workPackages.length > 0 ? { workPackages } : {}),
    ...(mobilityFlows.length > 0 ? { mobilityFlows } : {}),
    ...(selectedLumpSumEur ? { selectedLumpSumEur } : {}),
    ...(budgetText ? { budgetJustification: budgetText.slice(0, 2500) } : {}),
    ...(qualityText
      ? {
          riskMitigation: qualityText.slice(0, 2500),
          greenAndDigitalPractices: /yeşil|green|dijital|digital|iklim/i.test(qualityText)
            ? qualityText.slice(0, 1800)
            : "",
        }
      : {}),
    ...(followUp ? { followUp } : {}),
    ...(followUpText
      ? {
          disseminationPlan: followUpText.slice(0, 2500),
          sustainabilityPlan: /sürdürülebil|sustainab|entegrasyon|integration/i.test(followUpText)
            ? followUpText.slice(0, 2000)
            : "",
        }
      : {}),
    ...(summaryParts ? { summaryParts } : {}),
    ...(summaryText ? { summary: summaryText.slice(0, 2500) } : {}),
  };

  if (draftPatch.greenAndDigitalPractices === "") {
    delete draftPatch.greenAndDigitalPractices;
  }
  if (draftPatch.sustainabilityPlan === "") {
    delete draftPatch.sustainabilityPlan;
  }
  if (draftPatch.objectives === "") {
    delete draftPatch.objectives;
  }

  // Extract European added value / inclusion / evaluation snippets via keyword scan across whole text if empty
  if (!draftPatch.europeanAddedValue) {
    const euVal = extractLabeledValue(text, [
      /(?:european\s+added\s+value|avrupa\s+katma\s+değeri)\s*[:\-]\s*([^\n]{25,1200})/i,
    ]);
    if (euVal) draftPatch.europeanAddedValue = euVal;
  }
  if (!draftPatch.evaluationRecognition) {
    const evalTxt = extractLabeledValue(text, [
      /(?:evaluation|değerlendirme\s+ve\s+tanınma|europass)\s*[:\-]\s*([^\n]{25,1200})/i,
    ]);
    if (evalTxt) draftPatch.evaluationRecognition = evalTxt;
  }
  if (!draftPatch.barriersAndInclusion) {
    const incTxt = extractLabeledValue(text, [
      /(?:inclusion|kapsayıcılık|daha\s+az\s+imkânlı\w*|fewer\s+opportunities)\s*[:\-]\s*([^\n]{25,1200})/i,
    ]);
    if (incTxt) draftPatch.barriersAndInclusion = incTxt;
  }
  if (!draftPatch.safeguardingAndDataProtection && /kvkk|gdpr|safeguarding|veri\s+koruma/i.test(text)) {
    const safeTxt = extractLabeledValue(text, [
      /(?:safeguarding|kvkk|gdpr|veri\s+koruma|data\s+protection)\s*[:\-]\s*([^\n]{20,1000})/i,
    ]);
    if (safeTxt) draftPatch.safeguardingAndDataProtection = safeTxt;
  }

  const sourceHints: Partial<Record<FormSectionKey, string>> = {};
  if (contextText) sourceHints.call_context = "Context başlığından ayrıştırıldı.";
  if (partnerText) sourceHints.partnership_tasks = "Katılımcı kuruluş / ortaklık bölümünden ayrıştırıldı.";
  if (backgroundText) sourceHints.needs_target_groups = "Background / kurum profili bölümünden ayrıştırıldı.";
  if (objectivesText) sourceHints.relevance_eu_value = "Objectives / hedefler bölümünden ayrıştırıldı.";
  if (activitiesText) sourceHints.activities_work_packages = "Activities / iş paketleri bölümünden ayrıştırıldı.";
  if (budgetText) sourceHints.budget_mobility = "Budget / bütçe bölümünden ayrıştırıldı.";
  if (qualityText) sourceHints.risk_safety_inclusion = "Quality Standards / risk bölümünden ayrıştırıldı.";
  if (followUpText) sourceHints.impact_dissemination = "Follow-up / yaygınlaştırma bölümünden ayrıştırıldı.";
  if (summaryText) sourceHints.summary_smart_objectives = "Project Summary bölümünden ayrıştırıldı.";
  if (annexesText) {
    sourceHints.checklist_consolidation = `Belge: ${annexesText.slice(0, 400)}`;
  }

  const sectionReports = buildSectionReports(
    draftPatch,
    detectedActionCode,
    detectedCallYear,
    sourceHints
  );
  const filledCount = sectionReports.filter((r) => r.filled).length;

  // Honest confidence calculation
  let confidencePct = Math.min(82, 22 + filledCount * 6);
  if (text.length < 300) confidencePct = Math.min(confidencePct, 38);
  if (oidCount > 0) confidencePct = Math.min(85, confidencePct + 4);
  if (objectiveItems.length > 0 || workPackages.length > 0) {
    confidencePct = Math.min(88, confidencePct + 5);
  }

  if (filledCount <= 2) {
    warnings.push(
      "Belge başlıkları standart Erasmus+ Webform yapısından farklı olduğu için yalnızca sınırlı sayıda aşama otomatik eşleşti; aktarım sonrası eksik alanları gözden geçirin."
    );
  }
  if (oidCount === 0 && partners.length > 0) {
    warnings.push(
      "Belgede doğrulanmış OID numarası (E + 8 rakam) bulunamadı. Uydurma OID eklenmedi; lütfen Participating Organisations adımından el ile girin."
    );
  }

  return {
    ok: true,
    mode: "heuristic_fallback",
    fileName,
    extractedCharCount: text.length,
    detectedActionCode,
    detectedCallYear,
    detectedTitle,
    detectedAcronym,
    confidencePct,
    draftPatch,
    sectionReports,
    warnings,
  };
}
