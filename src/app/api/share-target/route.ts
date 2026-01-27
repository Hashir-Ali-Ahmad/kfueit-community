import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const title = formData.get("title") as string;
    const text = formData.get("text") as string;
    const url = formData.get("url") as string;

    // Build query params for pre-filling the create-post form
    const params = new URLSearchParams();
    if (title) params.append("title", title);
    if (text) params.append("text", text);
    if (url) params.append("url", url);

    // Redirect to create-post page with pre-filled content
    const redirectUrl = `/create-post?${params.toString()}`;

    return NextResponse.redirect(new URL(redirectUrl, req.url));
  } catch (error) {
    console.error("[Share Target] Error:", error);
    return NextResponse.redirect(new URL("/create-post", req.url));
  }
}
