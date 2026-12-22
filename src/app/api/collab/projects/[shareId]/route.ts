import { NextRequest, NextResponse } from "next/server";
import { normalizeProjectDraft, ProjectPreparationDraft } from "@/lib/erasmus/consistency";
import {
  CollaboratorRole,
  deleteSharedProject,
  generateInviteToken,
  getSharedProject,
  LinkAccessMode,
  resolveAccessRole,
  toPublicProjectView,
  upsertSharedProject,
} from "@/lib/collaboration/shared-projects";

export const dynamic = "force-dynamic";

function extractToken(req: NextRequest, bodyToken?: string): string | null {
  const fromQuery = new URL(req.url).searchParams.get("token");
  const fromHeader = req.headers.get("x-collab-token");
  return (bodyToken || fromHeader || fromQuery || "").trim() || null;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ shareId: string }> }
) {
  const { shareId } = await context.params;
  const project = getSharedProject(shareId);
  if (!project) {
    return NextResponse.json(
      { error: "NOT_FOUND", messageTr: "Paylaşılan proje bulunamadı." },
      { status: 404 }
    );
  }

  const token = extractToken(req);
  const { role } = resolveAccessRole(project, token);
  if (!role) {
    return NextResponse.json(
      {
        error: "FORBIDDEN",
        messageTr:
          "Bu proje yalnızca davet edilen kişilere açıktır. Geçerli bir davet bağlantısı kullanın.",
      },
      { status: 403 }
    );
  }

  return NextResponse.json({ project: toPublicProjectView(project, role) });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ shareId: string }> }
) {
  try {
    const { shareId } = await context.params;
    const project = getSharedProject(shareId);
    if (!project) {
      return NextResponse.json(
        { error: "NOT_FOUND", messageTr: "Paylaşılan proje bulunamadı." },
        { status: 404 }
      );
    }

    const body = (await req.json()) as {
      token?: string;
      action?:
        | "update_draft"
        | "add_comment"
        | "add_collaborator"
        | "update_role"
        | "remove_collaborator"
        | "update_link_access";
      draftPatch?: Partial<ProjectPreparationDraft>;
      actorName?: string;
      sectionKey?: string;
      commentBody?: string;
      collaborator?: {
        name?: string;
        email?: string;
        role?: Exclude<CollaboratorRole, "owner">;
      };
      collaboratorId?: string;
      role?: Exclude<CollaboratorRole, "owner">;
      linkAccess?: LinkAccessMode;
    };

    const token = extractToken(req, body.token);
    const { role, actor } = resolveAccessRole(project, token);
    if (!role || !actor) {
      return NextResponse.json(
        { error: "FORBIDDEN", messageTr: "Bu işlem için yetkiniz bulunmuyor." },
        { status: 403 }
      );
    }

    const now = new Date().toISOString();
    const action = body.action;

    if (action === "update_draft") {
      if (role !== "owner" && role !== "editor") {
        return NextResponse.json(
          {
            error: "READ_ONLY",
            messageTr: "Bu rolde (Okuyucu / Yorumcu) proje metinlerini düzenleyemezsiniz.",
          },
          { status: 403 }
        );
      }
      if (!body.draftPatch || typeof body.draftPatch !== "object") {
        return NextResponse.json(
          { error: "INVALID_PATCH", messageTr: "Güncellenecek alan verisi eksik." },
          { status: 400 }
        );
      }

      const nextDraft = normalizeProjectDraft(
        { ...project.draft, ...body.draftPatch },
        project.draft
      );
      project.draft = nextDraft;
      project.version += 1;
      project.updatedAt = now;
      project.updatedBy = (body.actorName || actor.name).trim() || actor.name;

      // Update lastActiveAt for invited collaborator
      const member = project.collaborators.find((c) => c.inviteToken === token);
      if (member) member.lastActiveAt = now;

      upsertSharedProject(project);
      return NextResponse.json({
        project: toPublicProjectView(project, role),
      });
    }

    if (action === "add_comment") {
      if (role === "viewer") {
        return NextResponse.json(
          {
            error: "VIEWER_NO_COMMENT",
            messageTr: "Okuyucu rolü yorum ekleyemez.",
          },
          { status: 403 }
        );
      }
      const text = (body.commentBody || "").trim();
      if (!text) {
        return NextResponse.json(
          { error: "EMPTY_COMMENT", messageTr: "Yorum metni boş olamaz." },
          { status: 400 }
        );
      }

      project.comments.push({
        id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sectionKey: (body.sectionKey || "Genel").trim(),
        authorName: (body.actorName || actor.name).trim() || actor.name,
        authorEmail: actor.email,
        authorRole: role,
        body: text.slice(0, 1500),
        createdAt: now,
      });
      project.updatedAt = now;
      upsertSharedProject(project);
      return NextResponse.json({
        project: toPublicProjectView(project, role),
      });
    }

    // All member & access-level changes require Owner role
    if (role !== "owner") {
      return NextResponse.json(
        {
          error: "OWNER_ONLY",
          messageTr: "Üye ve paylaşım yetkilerini yalnızca proje sahibi değiştirebilir.",
        },
        { status: 403 }
      );
    }

    if (action === "add_collaborator") {
      const email = (body.collaborator?.email || "").trim().toLowerCase();
      const name = (body.collaborator?.name || email.split("@")[0] || "Davetli").trim();
      const collabRole: Exclude<CollaboratorRole, "owner"> =
        body.collaborator?.role === "editor" ||
        body.collaborator?.role === "commenter" ||
        body.collaborator?.role === "viewer"
          ? body.collaborator.role
          : "viewer";

      if (!email || !email.includes("@")) {
        return NextResponse.json(
          { error: "INVALID_EMAIL", messageTr: "Geçerli bir e-posta adresi girin." },
          { status: 400 }
        );
      }

      const existing = project.collaborators.find((c) => c.email === email);
      let inviteToken: string;
      if (existing) {
        existing.name = name || existing.name;
        existing.role = collabRole;
        inviteToken = existing.inviteToken;
      } else {
        inviteToken = generateInviteToken();
        project.collaborators.push({
          id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          email,
          role: collabRole,
          inviteToken,
          addedAt: now,
        });
      }

      project.updatedAt = now;
      upsertSharedProject(project);
      const origin = req.headers.get("origin") || new URL(req.url).origin;
      return NextResponse.json({
        inviteUrl: `${origin}/paylasim/${project.shareId}?token=${encodeURIComponent(inviteToken)}`,
        inviteToken,
        project: toPublicProjectView(project, role),
      });
    }

    if (action === "update_role") {
      const target = project.collaborators.find((c) => c.id === body.collaboratorId);
      if (!target) {
        return NextResponse.json(
          { error: "MEMBER_NOT_FOUND", messageTr: "Ekip üyesi bulunamadı." },
          { status: 404 }
        );
      }
      if (
        body.role === "editor" ||
        body.role === "commenter" ||
        body.role === "viewer"
      ) {
        target.role = body.role;
      }
      project.updatedAt = now;
      upsertSharedProject(project);
      return NextResponse.json({
        project: toPublicProjectView(project, role),
      });
    }

    if (action === "remove_collaborator") {
      const before = project.collaborators.length;
      project.collaborators = project.collaborators.filter(
        (c) => c.id !== body.collaboratorId
      );
      if (project.collaborators.length === before) {
        return NextResponse.json(
          { error: "MEMBER_NOT_FOUND", messageTr: "Ekip üyesi bulunamadı." },
          { status: 404 }
        );
      }
      project.updatedAt = now;
      upsertSharedProject(project);
      return NextResponse.json({
        project: toPublicProjectView(project, role),
      });
    }

    if (action === "update_link_access") {
      const nextAccess: LinkAccessMode =
        body.linkAccess === "viewer_link" ||
        body.linkAccess === "editor_link" ||
        body.linkAccess === "restricted"
          ? body.linkAccess
          : "restricted";
      project.linkAccess = nextAccess;
      project.updatedAt = now;
      upsertSharedProject(project);
      return NextResponse.json({
        project: toPublicProjectView(project, role),
      });
    }

    return NextResponse.json(
      { error: "UNKNOWN_ACTION", messageTr: "Geçersiz işlem türü." },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: "UPDATE_FAILED",
        messageTr: "Güncelleme işlenemedi.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 400 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ shareId: string }> }
) {
  const { shareId } = await context.params;
  const project = getSharedProject(shareId);
  if (!project) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  const token = extractToken(req);
  const { role } = resolveAccessRole(project, token);
  if (role !== "owner") {
    return NextResponse.json({ error: "OWNER_ONLY" }, { status: 403 });
  }
  deleteSharedProject(shareId);
  return NextResponse.json({ deleted: true, shareId });
}
