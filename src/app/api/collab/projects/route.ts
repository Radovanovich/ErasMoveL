import { NextRequest, NextResponse } from "next/server";
import { normalizeProjectDraft, ProjectPreparationDraft } from "@/lib/erasmus/consistency";
import {
  createSharedProjectRecord,
  LinkAccessMode,
  listSharedProjects,
  timingSafeEqualStr,
  toPublicProjectView,
} from "@/lib/collaboration/shared-projects";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ownerEmailHeader = (req.headers.get("x-collab-owner-email") || "").trim().toLowerCase();
    const ownerTokenHeader = (req.headers.get("x-collab-owner-token") || "").trim();

    if (!ownerEmailHeader || !ownerEmailHeader.includes("@")) {
      return NextResponse.json(
        {
          error: "UNAUTHORIZED",
          messageTr: "Paylaşılan projeleri listelemek için geçerli bir sahip doğrulaması gereklidir.",
        },
        { status: 401 }
      );
    }

    const rows = listSharedProjects(ownerEmailHeader).map((p) => {
      const tokenMatches =
        Boolean(ownerTokenHeader) && timingSafeEqualStr(ownerTokenHeader, p.ownerToken);
      return {
        ...(tokenMatches ? { shareId: p.shareId } : {}),
        title: p.draft.title,
        actionCode: p.draft.actionCode,
        ownerName: p.ownerName,
        linkAccess: p.linkAccess,
        collaboratorCount: p.collaborators.length,
        version: p.version,
        updatedAt: p.updatedAt,
      };
    });
    return NextResponse.json({ projects: rows });
  } catch (err) {
    return NextResponse.json(
      {
        error: "LIST_FAILED",
        messageTr: "Projeler okunamadı.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      draft?: ProjectPreparationDraft;
      ownerName?: string;
      ownerEmail?: string;
      linkAccess?: LinkAccessMode;
    };

    if (!body?.draft || typeof body.draft !== "object") {
      return NextResponse.json(
        { error: "MISSING_DRAFT", messageTr: "Paylaşılacak proje taslağı eksik." },
        { status: 400 }
      );
    }

    const safeDraft = normalizeProjectDraft(body.draft, body.draft);
    const linkAccess: LinkAccessMode =
      body.linkAccess === "viewer_link" || body.linkAccess === "editor_link"
        ? body.linkAccess
        : "restricted";

    const record = createSharedProjectRecord({
      draft: safeDraft,
      ownerName: body.ownerName,
      ownerEmail: body.ownerEmail,
      linkAccess,
    });

    const origin = req.headers.get("origin") || new URL(req.url).origin;
    const ownerUrl = `${origin}/paylasim/${record.shareId}?token=${encodeURIComponent(record.ownerToken)}`;
    const shareUrl = `${origin}/paylasim/${record.shareId}`;

    return NextResponse.json(
      {
        shareId: record.shareId,
        ownerToken: record.ownerToken,
        ownerUrl,
        shareUrl,
        project: toPublicProjectView(record, "owner"),
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: "CREATE_FAILED",
        messageTr: "Paylaşım odası oluşturulamadı.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 400 }
    );
  }
}
