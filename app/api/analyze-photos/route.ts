import { generateText, Output } from "ai";
import { z } from "zod";
import { photoAnalysisSchema } from "@/lib/schemas";
import { requireApiAccess } from "@/lib/require-api";
import { aiErrorResponse, model } from "@/lib/ai";
import { listPhotoUrls } from "@/lib/deals";

export const maxDuration = 120;

const MAX_PHOTOS = 30;

const propertySchema = z
  .object({
    formattedAddress: z.string().optional(),
    squareFootage: z.number().optional(),
    bedrooms: z.number().optional(),
    bathrooms: z.number().optional(),
    yearBuilt: z.number().optional(),
  })
  .nullable()
  .optional();

// Clients send a dealId and the server loads the stored photos; inline data URLs exceed the 4.5 MB request limit.
// The inline `photos` form is kept for older mobile builds.
const bodySchema = z.union([
  z.object({ dealId: z.string().min(1), property: propertySchema }),
  z.object({
    photos: z
      .array(z.object({ room: z.string(), dataUrl: z.string().startsWith("data:image/") }))
      .min(1)
      .max(MAX_PHOTOS),
    property: propertySchema,
  }),
]);

export async function POST(req: Request) {
  const access = await requireApiAccess();
  if ("error" in access) return access.error;

  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return Response.json({ error: "Upload at least one photo" }, { status: 400 });
  }
  const { property } = parsed.data;

  let photos: { room: string; src: string }[];
  if ("dealId" in parsed.data) {
    const rows = await listPhotoUrls(access.orgId, parsed.data.dealId);
    photos = rows
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .slice(0, MAX_PHOTOS)
      .map((p) => ({ room: p.room, src: p.url }));
  } else {
    photos = parsed.data.photos.map((p) => ({ room: p.room, src: p.dataUrl }));
  }
  if (!photos.length) {
    return Response.json({ error: "Upload at least one photo" }, { status: 400 });
  }

  const facts = property
    ? `Property facts: ${JSON.stringify(property)}. Use the square footage to size flooring, paint, and drywall quantities.`
    : "No property facts are available; estimate quantities for a typical 1,500 sq ft house.";

  try {
    const { output } = await generateText({
      model,
      instructions:
        "You are an experienced residential rehab estimator and home inspector working for a real estate investor. " +
        "Assess condition from photos, flag risks honestly, and propose a practical rehab scope that brings the house to typical " +
        "neighborhood resale standard (not luxury). Quantities should be realistic material quantities.",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: `${facts}\nAnalyze these ${photos.length} photos. Each photo is preceded by its room label.` },
            ...photos.flatMap((p, i) => [
              { type: "text" as const, text: `Photo ${i + 1} - ${p.room}` },
              {
                type: "file" as const,
                mediaType: "image",
                data: p.src.startsWith("data:") ? p.src : new URL(p.src),
              },
            ]),
          ],
        },
      ],
      output: Output.object({ schema: photoAnalysisSchema }),
    });

    return Response.json(output);
  } catch (err) {
    return aiErrorResponse(err);
  }
}
