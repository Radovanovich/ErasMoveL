import { NextRequest, NextResponse } from "next/server";
import { normalizeProjectDraft, ProjectPreparationDraft } from "@/lib/erasmus/consistency";
import {
  createSharedProjectRecord,
  LinkAccessMode,
  listSharedProjects,
  toPublicProjectView,
} from "@/lib/collaboration/shared-projects";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const ownerEmail = searchParams.get("ownerEmail") || undefined;
  const rows = listSharedProjects(ownerEmail).map((p) => ({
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
