import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGuest } from "@/lib/auth/guards";
import {
  canonicalSpotifyTrackUrl,
  parseSpotifyOEmbedTitle,
  parseSpotifyTrackId,
} from "@/lib/spotify";

const resolveSchema = z.object({
  url: z.string().trim().min(1, "Paste a Spotify track link").max(400),
});

interface SpotifyOEmbedResponse {
  title?: string;
  author_name?: string;
  thumbnail_url?: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function extractArtistFromOgHtml(html: string): string {
  const ogDesc =
    html.match(
      /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i
    )?.[1] ??
    html.match(
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i
    )?.[1];
  if (ogDesc) {
    const firstPart = decodeHtmlEntities(ogDesc).split("·")[0]?.trim() ?? "";
    if (firstPart && !firstPart.toLowerCase().includes("listen to")) {
      return firstPart;
    }
  }
  return "";
}

export async function POST(req: Request) {
  const auth = await requireGuest();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = resolveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid Spotify link." },
      { status: 400 }
    );
  }

  const spotifyTrackId = parseSpotifyTrackId(parsed.data.url);
  if (!spotifyTrackId) {
    return NextResponse.json(
      {
        error:
          "Paste a valid Spotify track link (e.g. https://open.spotify.com/track/...).",
      },
      { status: 400 }
    );
  }

  const canonicalUrl = canonicalSpotifyTrackUrl(spotifyTrackId);

  try {
    const res = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(canonicalUrl)}`,
      { signal: AbortSignal.timeout(4500) }
    );

    if (!res.ok) {
      return NextResponse.json({
        ok: true,
        resolved: false,
        spotifyTrackId,
        spotifyUrl: canonicalUrl,
        title: "",
        artist: "",
        artworkUrl: "",
        message:
          "Couldn't fetch details automatically — enter Title & Artist manually below.",
      });
    }

    const data = (await res.json()) as SpotifyOEmbedResponse;
    const parsedTitle = parseSpotifyOEmbedTitle(
      data.title ?? "",
      data.author_name
    );
    const title = parsedTitle.title;
    let artist = parsedTitle.artist;

    // Spotify oEmbed omits author_name on track links; best-effort fast og:description lookup
    if (title && !artist) {
      try {
        const pageRes = await fetch(canonicalUrl, {
          signal: AbortSignal.timeout(2500),
          headers: { "User-Agent": "Mozilla/5.0" },
        });
        if (pageRes.ok) {
          const html = await pageRes.text();
          artist = extractArtistFromOgHtml(html);
        }
      } catch {
        // Safe fallback: user can fill Artist in 1 tap
      }
    }

    return NextResponse.json({
      ok: true,
      resolved: Boolean(title),
      spotifyTrackId,
      spotifyUrl: canonicalUrl,
      title,
      artist,
      artworkUrl: data.thumbnail_url ?? "",
      message: !title
        ? "Couldn't read track title — enter Title & Artist manually below."
        : !artist
        ? "Track loaded! Confirm Artist below."
        : "",
    });
  } catch {
    return NextResponse.json({
      ok: true,
      resolved: false,
      spotifyTrackId,
      spotifyUrl: canonicalUrl,
      title: "",
      artist: "",
      artworkUrl: "",
      message:
        "Spotify took too long to respond — enter Title & Artist manually below.",
    });
  }
}
