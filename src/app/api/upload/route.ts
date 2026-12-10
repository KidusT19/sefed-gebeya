import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { requireSessionUser } from "@/lib/session";

const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB per image
const MAX_SERVERLESS_FALLBACK_BYTES = 1.5 * 1024 * 1024; // 1.5MB if Blob token unset

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

function hasValidImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === "image/jpeg" || mime === "image/jpg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === "image/webp") {
    return buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP";
  }
  if (mime === "image/gif") {
    const hdr = buf.toString("ascii", 0, 6);
    return hdr === "GIF87a" || hdr === "GIF89a";
  }
  return false;
}

export async function POST(req: Request) {
  try {
    const { errorResponse } = await requireSessionUser();
    if (errorResponse) return errorResponse;

    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json(
        { success: false, error: "No files provided" },
        { status: 400 }
      );
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { success: false, error: `Maximum ${MAX_FILES} images allowed per upload.` },
        { status: 400 }
      );
    }

    const useVercelBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
    const isServerless = Boolean(process.env.VERCEL);

    if (!useVercelBlob && !isServerless) {
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      await mkdir(uploadsDir, { recursive: true });
    }

    const uploadedUrls: string[] = [];

    for (const file of files) {
      const ext = ALLOWED_MIME_TO_EXT[file.type];
      if (!ext) {
        return NextResponse.json(
          { success: false, error: "Only JPG, PNG, WEBP, and GIF image files are allowed." },
          { status: 400 }
        );
      }

      if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { success: false, error: "Each image must be under 5MB." },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      if (!hasValidImageMagicBytes(buffer, file.type)) {
        return NextResponse.json(
          { success: false, error: "Uploaded file contents do not match a valid image format." },
          { status: 400 }
        );
      }

      const cleanName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}${ext}`;

      if (useVercelBlob) {
        const blob = await put(`sefed-uploads/${cleanName}`, buffer, {
          access: "public",
          contentType: file.type,
        });
        uploadedUrls.push(blob.url);
      } else if (isServerless) {
        if (buffer.length > MAX_SERVERLESS_FALLBACK_BYTES) {
          return NextResponse.json(
            {
              success: false,
              error: "Image exceeds 1.5MB fallback limit. Configure BLOB_READ_WRITE_TOKEN for large uploads.",
            },
            { status: 400 }
          );
        }
        uploadedUrls.push(`data:${file.type};base64,${buffer.toString("base64")}`);
      } else {
        const uploadPath = path.join(process.cwd(), "public", "uploads", cleanName);
        await writeFile(uploadPath, buffer);
        uploadedUrls.push(`/uploads/${cleanName}`);
      }
    }

    return NextResponse.json({
      success: true,
      urls: uploadedUrls,
      count: uploadedUrls.length,
    });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { success: false, error: "File upload failed: " + error.message },
      { status: 500 }
    );
  }
}
