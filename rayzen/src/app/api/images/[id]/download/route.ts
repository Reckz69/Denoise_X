import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/config";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.cookies.get("access_token")?.value;
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const processed = searchParams.get("processed") === "true";

    if (!token) {
      return NextResponse.json({ detail: "Not authenticated" }, { status: 401 });
    }

    const downloadUrl = `${API_BASE_URL}/images/${id}/download${processed ? "?processed=true" : ""}`;
    
    const response = await fetch(downloadUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      return NextResponse.json({ detail: "Download failed" }, { status: response.status });
    }

    const imageBuffer = await response.arrayBuffer();
    const contentType = response.headers.get("content-type") || "image/png";

    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": response.headers.get("Content-Disposition") || "attachment",
      },
    });
  } catch {
    return NextResponse.json({ detail: "Download failed" }, { status: 500 });
  }
}
