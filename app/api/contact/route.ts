import { z } from "zod";
import { sendContactEmail } from "@/lib/email";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  company: z.string().trim().max(160).optional(),
  message: z.string().trim().min(5).max(5000),
  // Honeypot: hidden from people, filled in by bots.
  website: z.string().optional(),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Please enter your name, a valid email, and a message." }, { status: 400 });
  }
  const { website, ...fields } = parsed.data;
  if (website) return Response.json({ ok: true });

  const failed = () =>
    Response.json({ error: "We couldn't send your message. Please email contact@domicomp-ai.com." }, { status: 502 });
  try {
    const { error } = await sendContactEmail(fields);
    if (error) {
      console.error("[contact] send failed", error);
      return failed();
    }
  } catch (err) {
    console.error("[contact] send failed", err);
    return failed();
  }
  return Response.json({ ok: true });
}
