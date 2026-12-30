import { NextRequest, NextResponse } from "next/server";
import { normalizeProjectDraft, ProjectPreparationDraft } from "@/lib/erasmus/consistency";
import {
  CollaboratorRole,
  deleteSharedProject,
  generateInviteToken,
  getSharedProject,
  LinkAccessMode,
  resolveAccessRole,
  timingSafeEqualStr,
  toPublicProjectView,
  upsertSharedProject,
} from "@/lib/collaboration/shared-projects";

export const dynamic = "force-dynamic";

const ALLOWED_DRAFT_FIELDS = [
  "title",
  "titleEn",
  "summary",
  "needsAnalysis",
  "objectives",
  "activitiesAndMethodology",
  "disseminationPlan",
  "budgetJustification",
] as const;

type EditableNarrativeField = (typeof ALLOWED_DRAFT_FIELDS)[number];

function pickEditableDraftPatch(
  rawPatch: Record<string, unknown>
): Partial<Record<EditableNarrativeField, string>> {
  const safe: Partial<Record<EditableNarrativeField, string>> = {};
  for (const key of ALLOWED_DRAFT_FIELDS) {
    if (typeof rawPatch[key] === "string") {
      safe[key] = rawPatch[key];
    }
  }
  return safe;
}

function mirrorNarrativeEditsToOfficial(
  draft: ProjectPreparationDraft,
  safePatch: Partial<Record<EditableNarrativeField, string>>
): void {
  if (typeof safePatch.summary === "string") {
    const raw = safePatch.summary;
    const bgMatch = raw.match(/(?:^|\n\n)Arka Plan:\s*([\s\S]*?)(?=\n\n(?:Hedefler|Sonuçlar):|$)/);
    const objMatch = raw.match(/(?:^|\n\n)Hedefler:\s*([\s\S]*?)(?=\n\nSonuçlar:|$)/);
    const resMatch = raw.match(/(?:^|\n\n)Sonuçlar:\s*([\s\S]*)$/);
    if (bgMatch || objMatch || resMatch) {
      draft.summaryParts = {
        ...draft.summaryParts,
        backgroundTr: bgMatch ? bgMatch[1].trim() : "",
        objectivesTr: objMatch ? objMatch[1].trim() : "",
        resultsTr: resMatch ? resMatch[1].trim() : "",
      };
    } else {
      draft.summaryParts = {
        ...draft.summaryParts,
        backgroundTr: raw,
        objectivesTr: "",
        resultsTr: "",
      };
    }
  }

  if (typeof safePatch.disseminationPlan === "string") {
    const raw = safePatch.disseminationPlan;
    const internalMatch = raw.match(
      /(?:^|\n\n)Kurum İçi:\s*([\s\S]*?)(?=\n\n(?:Diğer Kurumlar ve Kamuoyu|AB Görünürlüğü):|$)/
    );
    const publicMatch = raw.match(
      /(?:^|\n\n)Diğer Kurumlar ve Kamuoyu:\s*([\s\S]*?)(?=\n\nAB Görünürlüğü:|$)/
    );
    const euMatch = raw.match(/(?:^|\n\n)AB Görünürlüğü:\s*([\s\S]*)$/);
    if (internalMatch || publicMatch || euMatch) {
      draft.followUp = {
        ...draft.followUp,
        shareWithinOrganisation: internalMatch ? internalMatch[1].trim() : "",
        shareWithOtherOrgsAndPublic: publicMatch ? publicMatch[1].trim() : "",
        publiclyAcknowledgeEuFunding: euMatch ? euMatch[1].trim() : "",
      };
    } else {
      draft.followUp = {
        ...draft.followUp,
        shareWithinOrganisation: raw,
        shareWithOtherOrgsAndPublic: "",
        publiclyAcknowledgeEuFunding: "",
      };
    }
  }
}

function extractToken(req: NextRequest, bodyToken?: string): string | null {
  const fromQuery = new URL(req.url).searchParams.get("token");
  const fromHeader = req.headers.get("x-collab-token");
  const raw = (bodyToken || fromHeader || fromQuery || "").trim();
  return raw ? raw.slice(0, 200) : null;
}

/**
 * İşlemi yapan kişinin görünen adı: davetli üye / sahip için sunucudaki kayıtlı ad
 * kullanılır (kimlik taklidi engellenir). Yalnızca anonim bağlantı kullanıcıları kendi
 * adını girebilir ve bu ad "(Bağlantı)" etiketiyle işaretlenir.
 */
function resolveDisplayName(
  actor: { name: string },
  isAnonymousLink: boolean,
  requestedName?: string
): string {
  if (!isAnonymousLink) return actor.name;
  const clean = (requestedName || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 60);
  return clean ? `${clean} (Bağlantı)` : actor.name;
}

export async function GET(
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

    const token = extractToken(req);
    const { role, isAnonymousLink } = resolveAccessRole(project, token);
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

    return NextResponse.json({
      project: toPublicProjectView(project, role, { isAnonymousLink }),
    });
  } catch (err) {
    console.error("[ErasMoveL Collab] READ_FAILED", err);
    return NextResponse.json(
      {
        error: "READ_FAILED",
        messageTr: "Paylaşılan proje okunamadı.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ shareId: string }> }
) {
  try {
    const { shareId } = await context.params;

    const body = (await req.json()) as {
      token?: string;
      action?:
        | "update_draft"
        | "add_comment"
        | "add_collaborator"
        | "update_role"
        | "remove_collaborator"
        | "update_link_access";
      draftPatch?: Record<string, unknown>;
      baseVersion?: number;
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

    // Re-read after awaiting req.json() to avoid stale pre-parse snapshots clobbering concurrent mutations
    const project = getSharedProject(shareId);
    if (!project) {
      return NextResponse.json(
        { error: "NOT_FOUND", messageTr: "Paylaşılan proje bulunamadı." },
        { status: 404 }
      );
    }

    const token = extractToken(req, body.token);
    const { role, actor, isAnonymousLink } = resolveAccessRole(project, token);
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
      if (!body.draftPatch || typeof body.draftPatch !== "object" || Array.isArray(body.draftPatch)) {
        return NextResponse.json(
          { error: "INVALID_PATCH", messageTr: "Güncellenecek alan verisi eksik." },
          { status: 400 }
        );
      }
      if (typeof body.baseVersion === "number" && body.baseVersion !== project.version) {
        return NextResponse.json(
          {
            error: "VERSION_CONFLICT",
            messageTr:
              "Belge siz düzenlerken başka bir kullanıcı tarafından güncellendi (v" +
              project.version +
              "). Lütfen yenileyip tekrar deneyin.",
            currentVersion: project.version,
            project: toPublicProjectView(project, role, { isAnonymousLink }),
          },
          { status: 409 }
        );
      }

      const safePatch = pickEditableDraftPatch(body.draftPatch);
      for (const key of Object.keys(safePatch) as EditableNarrativeField[]) {
        const v = safePatch[key];
        if (typeof v === "string" && v.length > 20000) {
          safePatch[key] = v.slice(0, 20000);
        }
      }
      if (Object.keys(safePatch).length === 0) {
        return NextResponse.json(
          { error: "INVALID_PATCH", messageTr: "Düzenlenebilir geçerli alan bulunamadı." },
          { status: 400 }
        );
      }

      const nextDraft = normalizeProjectDraft(
        { ...project.draft, ...safePatch },
        project.draft
      );
      // Preserve exact patched narrative values after normalizeProjectDraft so syncLegacyNarrativeFieldsFromOfficial doesn't revert them
      for (const key of ALLOWED_DRAFT_FIELDS) {
        if (typeof safePatch[key] === "string") {
          nextDraft[key] = safePatch[key];
        }
      }
      mirrorNarrativeEditsToOfficial(nextDraft, safePatch);

      project.draft = nextDraft;
      project.version += 1;
      project.updatedAt = now;
      project.updatedBy = resolveDisplayName(actor, isAnonymousLink, body.actorName);

      // Update lastActiveAt for invited collaborator
      if (token) {
        const member = project.collaborators.find((c) =>
          timingSafeEqualStr(c.inviteToken, token)
        );
        if (member) member.lastActiveAt = now;
      }

      upsertSharedProject(project);
      return NextResponse.json({
        project: toPublicProjectView(project, role, { isAnonymousLink }),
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

      if (project.comments.length >= 500) {
        return NextResponse.json(
          { error: "COMMENT_LIMIT", messageTr: "Bu proje için yorum sınırına (500) ulaşıldı." },
          { status: 400 }
        );
      }
      project.comments.push({
        id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sectionKey: (body.sectionKey || "Genel").trim().slice(0, 80) || "Genel",
        authorName: resolveDisplayName(actor, isAnonymousLink, body.actorName),
        authorEmail: actor.email,
        authorRole: role,
        body: text.slice(0, 1500),
        createdAt: now,
      });
      project.updatedAt = now;
      upsertSharedProject(project);
      return NextResponse.json({
        project: toPublicProjectView(project, role, { isAnonymousLink }),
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
      const email = (body.collaborator?.email || "").trim().toLowerCase().slice(0, 200);
      const name = (body.collaborator?.name || email.split("@")[0] || "Davetli").trim().slice(0, 80);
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
      if (!existing && project.collaborators.length >= 50) {
        return NextResponse.json(
          { error: "MEMBER_LIMIT", messageTr: "Bir projeye en fazla 50 ekip üyesi eklenebilir." },
          { status: 400 }
        );
      }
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
        project: toPublicProjectView(project, role, { isAnonymousLink }),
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
        project: toPublicProjectView(project, role, { isAnonymousLink }),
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
        project: toPublicProjectView(project, role, { isAnonymousLink }),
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
        project: toPublicProjectView(project, role, { isAnonymousLink }),
      });
    }

    return NextResponse.json(
      { error: "UNKNOWN_ACTION", messageTr: "Geçersiz işlem türü." },
      { status: 400 }
    );
  } catch (err) {
    console.error("[ErasMoveL Collab] UPDATE_FAILED", err);
    return NextResponse.json(
      {
        error: "UPDATE_FAILED",
        messageTr: "Güncelleme işlenemedi.",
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
