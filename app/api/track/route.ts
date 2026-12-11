import { z } from "zod";
import { isBot, recordPageView } from "@/lib/analytics";

const bodySchema = z.object({
  path: z.string().startsWith("/").max(300),
  source: z.string().max(100).nullable().optional(),
});

export async function POST(req: Request) {
  const userAgent = req.headers.get("user-agent") ?? "";
  if (isBot(userAgent)) return new Response(null, { status: 204 });

  let body: unknown;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success || parsed.data.path.startsWith("/app") || parsed.data.path.startsWith("/api")) {
    return new Response(null, { status: 400 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? "";
  try {
    await recordPageView({
      path: parsed.data.path,
      source: parsed.data.source?.toLowerCase() || null,
      ip,
      userAgent,
    });
  } catch (err) {
    console.error("[track] failed to record page view", err);
  }
  return new Response(null, { status: 204 });
}
