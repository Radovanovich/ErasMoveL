import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ProjectPreparationDraft } from "@/lib/erasmus/consistency";

export type CollaboratorRole = "owner" | "editor" | "commenter" | "viewer";
export type LinkAccessMode = "restricted" | "viewer_link" | "editor_link";

export interface ProjectCollaborator {
  id: string;
  name: string;
  email: string;
  role: Exclude<CollaboratorRole, "owner">;
  inviteToken: string;
  addedAt: string;
  lastActiveAt?: string;
}

export interface SharedComment {
  id: string;
  sectionKey: string;
  authorName: string;
  authorEmail: string;
  authorRole: CollaboratorRole;
  body: string;
  createdAt: string;
}

export interface SharedProjectRecord {
  shareId: string;
  ownerToken: string;
  ownerName: string;
  ownerEmail: string;
  linkAccess: LinkAccessMode;
  version: number;
  updatedAt: string;
  updatedBy: string;
  draft: ProjectPreparationDraft;
  collaborators: ProjectCollaborator[];
  comments: SharedComment[];
}

export interface PublicCollaboratorView {
  id: string;
  name: string;
  email: string;
  role: Exclude<CollaboratorRole, "owner">;
  inviteToken?: string;
  addedAt: string;
  lastActiveAt?: string;
}

export interface PublicSharedProjectView {
  shareId: string;
  ownerName: string;
  ownerEmail: string;
  linkAccess: LinkAccessMode;
  version: number;
  updatedAt: string;
  updatedBy: string;
  draft: ProjectPreparationDraft;
  collaborators: PublicCollaboratorView[];
  comments: SharedComment[];
  resolvedRole: CollaboratorRole;
  canEdit: boolean;
  canComment: boolean;
  canManageMembers: boolean;
}

const STORE_FILE = path.join(os.tmpdir(), "erasmovel-shared-projects.json");
/** Disk doldurma (DoS) koruması: sunucu başına azami paylaşım odası */
const MAX_SHARED_PROJECTS = 5000;

function randomToken(bytes = 12): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function generateShareId(): string {
  // 64 bit rastgelelik: "Bağlantıya sahip herkes" modunda paylaşım kimliğinin tahmin edilmesini engeller
  return `prj-${crypto.randomBytes(8).toString("hex")}`;
}

export function generateInviteToken(): string {
  return randomToken(16);
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function readAllFromDisk(): Record<string, SharedProjectRecord> {
  if (!fs.existsSync(STORE_FILE)) return {};
  const raw = fs.readFileSync(STORE_FILE, "utf8");
  if (!raw.trim()) return {};
  const parsed = JSON.parse(raw) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Shared projects store format is invalid.");
  }
  return parsed as Record<string, SharedProjectRecord>;
}

function writeAllToDisk(map: Record<string, SharedProjectRecord>): void {
  const dir = path.dirname(STORE_FILE);
  const tmpFile = path.join(
    dir,
    `.erasmovel-shared-projects.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`
  );
  try {
    fs.writeFileSync(tmpFile, JSON.stringify(map, null, 2), "utf8");
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // ignore temp cleanup errors
    }
    console.warn("[ErasMoveL Collab] Disk persistence error:", err);
    throw err;
  }
}

export function listSharedProjects(ownerEmail?: string): SharedProjectRecord[] {
  const all = Object.values(readAllFromDisk());
  const filtered = ownerEmail
    ? all.filter((p) => p.ownerEmail.toLowerCase() === ownerEmail.toLowerCase())
    : all;
  return filtered.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

export function getSharedProject(shareId: string): SharedProjectRecord | null {
  if (typeof shareId !== "string" || !/^prj-[a-f0-9]{8,32}$/.test(shareId)) return null;
  const all = readAllFromDisk();
  return Object.prototype.hasOwnProperty.call(all, shareId) ? all[shareId] : null;
}

export function upsertSharedProject(record: SharedProjectRecord): SharedProjectRecord {
  const all = readAllFromDisk();
  if (!all[record.shareId] && Object.keys(all).length >= MAX_SHARED_PROJECTS) {
    throw new Error("Shared project store capacity reached.");
  }
  all[record.shareId] = record;
  writeAllToDisk(all);
  return record;
}

export function deleteSharedProject(shareId: string): boolean {
  const all = readAllFromDisk();
  if (!all[shareId]) return false;
  delete all[shareId];
  writeAllToDisk(all);
  return true;
}

export function resolveAccessRole(
  project: SharedProjectRecord,
  token?: string | null
): {
  role: CollaboratorRole | null;
  actor: { name: string; email: string } | null;
  isAnonymousLink: boolean;
} {
  const cleanToken = (token || "").trim();

  if (cleanToken && timingSafeEqualStr(cleanToken, project.ownerToken)) {
    return {
      role: "owner",
      actor: { name: project.ownerName, email: project.ownerEmail },
      isAnonymousLink: false,
    };
  }

  if (cleanToken) {
    const member = project.collaborators.find((c) =>
      timingSafeEqualStr(c.inviteToken, cleanToken)
    );
    if (member) {
      return {
        role: member.role,
        actor: { name: member.name, email: member.email },
        isAnonymousLink: false,
      };
    }
  }

  if (project.linkAccess === "editor_link") {
    return {
      role: "editor",
      actor: { name: "Bağlantılı Düzenleyici", email: "link-editor@erasmovel.local" },
      isAnonymousLink: true,
    };
  }
  if (project.linkAccess === "viewer_link") {
    return {
      role: "viewer",
      actor: { name: "Bağlantılı Okuyucu", email: "link-viewer@erasmovel.local" },
      isAnonymousLink: true,
    };
  }

  return { role: null, actor: null, isAnonymousLink: false };
}

export function toPublicProjectView(
  project: SharedProjectRecord,
  role: CollaboratorRole,
  options?: { isAnonymousLink?: boolean }
): PublicSharedProjectView {
  const canManageMembers = role === "owner";
  const canEdit = role === "owner" || role === "editor";
  const canComment = role === "owner" || role === "editor" || role === "commenter";
  const redactEmails = Boolean(options?.isAnonymousLink);

  return {
    shareId: project.shareId,
    ownerName: project.ownerName,
    ownerEmail: redactEmails ? "" : project.ownerEmail,
    linkAccess: project.linkAccess,
    version: project.version,
    updatedAt: project.updatedAt,
    updatedBy: project.updatedBy,
    draft: project.draft,
    collaborators: project.collaborators.map((c) => ({
      id: c.id,
      name: c.name,
      email: redactEmails ? "" : c.email,
      role: c.role,
      // Only owner sees personal invite tokens
      inviteToken: canManageMembers ? c.inviteToken : undefined,
      addedAt: c.addedAt,
      lastActiveAt: c.lastActiveAt,
    })),
    comments: redactEmails
      ? project.comments.map((cm) => ({ ...cm, authorEmail: "" }))
      : project.comments,
    resolvedRole: role,
    canEdit,
    canComment,
    canManageMembers,
  };
}

export function createSharedProjectRecord(params: {
  draft: ProjectPreparationDraft;
  ownerName?: string;
  ownerEmail?: string;
  linkAccess?: LinkAccessMode;
  shareId?: string;
}): SharedProjectRecord {
  const now = new Date().toISOString();
  const ownerName = (params.ownerName || "Proje Sahibi").trim() || "Proje Sahibi";
  const ownerEmail = (params.ownerEmail || "owner@erasmovel.local").trim().toLowerCase();

  const record: SharedProjectRecord = {
    shareId: params.shareId || generateShareId(),
    ownerToken: randomToken(24),
    ownerName,
    ownerEmail,
    linkAccess: params.linkAccess || "restricted",
    version: 1,
    updatedAt: now,
    updatedBy: ownerName,
    draft: params.draft,
    collaborators: [],
    comments: [],
  };

  return upsertSharedProject(record);
}
