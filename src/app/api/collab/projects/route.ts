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

    if (!ownerEmailHeader || !ownerEmailHeader.includes("@") || !ownerTokenHeader) {
      return NextResponse.json(
        {
          error: "UNAUTHORIZED",
          messageTr: "Paylaşılan projeleri listelemek için geçerli bir sahip doğrulaması gereklidir.",
        },
        { status: 401 }
      );
    }

    // Yalnızca sahip anahtarı eşleşen projeler döner (e-posta tek başına kimlik doğrulamaz)
    const rows = listSharedProjects(ownerEmailHeader)
      .filter((p) => timingSafeEqualStr(ownerTokenHeader, p.ownerToken))
      .map((p) => ({
        shareId: p.shareId,
        title: p.draft.title,
        actionCode: p.draft.actionCode,
        ownerName: p.ownerName,
        linkAccess: p.linkAccess,
        collaboratorCount: p.collaborators.length,
        version: p.version,
        updatedAt: p.updatedAt,
      }));
    return NextResponse.json({ projects: rows });
  } catch (err) {
    console.error("[ErasMoveL Collab] LIST_FAILED", err);
    return NextResponse.json(
      {
        error: "LIST_FAILED",
        messageTr: "Projeler okunamadı.",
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
      ownerName: typeof body.ownerName === "string" ? body.ownerName.slice(0, 120) : undefined,
      ownerEmail: typeof body.ownerEmail === "string" ? body.ownerEmail.slice(0, 200) : undefined,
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
    console.error("[ErasMoveL Collab] CREATE_FAILED", err);
    return NextResponse.json(
      {
        error: "CREATE_FAILED",
        messageTr: "Paylaşım odası oluşturulamadı.",
      },
      { status: 400 }
    );
  }
}
