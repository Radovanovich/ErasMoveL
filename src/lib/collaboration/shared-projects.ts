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

function randomToken(bytes = 12): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function generateShareId(): string {
  return `prj-${crypto.randomBytes(5).toString("hex")}`;
}

export function generateInviteToken(): string {
  return randomToken(10);
}

function readAllFromDisk(): Record<string, SharedProjectRecord> {
  try {
    if (!fs.existsSync(STORE_FILE)) return {};
    const raw = fs.readFileSync(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Record<string, SharedProjectRecord>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeAllToDisk(map: Record<string, SharedProjectRecord>): void {
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(map, null, 2), "utf8");
  } catch (err) {
    console.warn("[ErasMoveL Collab] Disk persistence warning:", err);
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
  const all = readAllFromDisk();
  return all[shareId] || null;
}

export function upsertSharedProject(record: SharedProjectRecord): SharedProjectRecord {
  const all = readAllFromDisk();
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
): { role: CollaboratorRole | null; actor: { name: string; email: string } | null } {
  const cleanToken = (token || "").trim();

  if (cleanToken && cleanToken === project.ownerToken) {
    return {
      role: "owner",
      actor: { name: project.ownerName, email: project.ownerEmail },
    };
  }

  if (cleanToken) {
    const member = project.collaborators.find((c) => c.inviteToken === cleanToken);
    if (member) {
      return {
        role: member.role,
        actor: { name: member.name, email: member.email },
      };
    }
  }

  if (project.linkAccess === "editor_link") {
    return {
      role: "editor",
      actor: { name: "Bağlantılı Düzenleyici", email: "link-editor@erasmovel.local" },
    };
  }
  if (project.linkAccess === "viewer_link") {
    return {
      role: "viewer",
      actor: { name: "Bağlantılı Okuyucu", email: "link-viewer@erasmovel.local" },
    };
  }

  return { role: null, actor: null };
}

export function toPublicProjectView(
  project: SharedProjectRecord,
  role: CollaboratorRole
): PublicSharedProjectView {
  const canManageMembers = role === "owner";
  const canEdit = role === "owner" || role === "editor";
  const canComment = role === "owner" || role === "editor" || role === "commenter";

  return {
    shareId: project.shareId,
    ownerName: project.ownerName,
    ownerEmail: project.ownerEmail,
    linkAccess: project.linkAccess,
    version: project.version,
    updatedAt: project.updatedAt,
    updatedBy: project.updatedBy,
    draft: project.draft,
    collaborators: project.collaborators.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      role: c.role,
      // Only owner sees personal invite tokens
      inviteToken: canManageMembers ? c.inviteToken : undefined,
      addedAt: c.addedAt,
      lastActiveAt: c.lastActiveAt,
    })),
    comments: project.comments,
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
    ownerToken: randomToken(14),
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
