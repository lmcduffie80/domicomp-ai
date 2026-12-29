"use client";

import { useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { BarChart3, Hammer, MapPin, Search } from "lucide-react";
import property from "@/public/screenshots/property.jpg";
import comps from "@/public/screenshots/comps.jpg";
import rehab from "@/public/screenshots/rehab.jpg";
import summary from "@/public/screenshots/summary.jpg";

const STEPS: { id: string; icon: typeof Search; label: string; title: string; body: string; image: StaticImageData; alt: string }[] = [
  {
    id: "property",
    icon: Search,
    label: "Search",
    title: "Type an address, get the facts",
    body: "Beds, baths, square footage, year built, last sale, and an automated value estimate come back in seconds from public records.",
    image: property,
    alt: "DomiComp AI property search showing public-record details and a RentCast value estimate",
  },
  {
    id: "comps",
    icon: MapPin,
    label: "Comps & ARV",
    title: "Comparable sales on a map",
    body: "See every nearby comp on the map and in a table. Include or exclude any of them, then let AI adjust each one and estimate your after-repair value.",
    image: comps,
    alt: "Map and table of nearby comparable sales with the deal summary beside them",
  },
  {
    id: "rehab",
    icon: Hammer,
    label: "Rehab budget",
    title: "A rehab budget priced at real stores",
    body: "List the work, or let AI build it from your photos. Each line is matched to a real Home Depot or Lowe's product and priced for the property's zip code.",
    image: rehab,
    alt: "Rehab budget with line items priced from Home Depot and Lowe's",
  },
  {
    id: "summary",
    icon: BarChart3,
    label: "Numbers & AI",
    title: "Your max offer, profit, and a second opinion",
    body: "Max offer, estimated profit, and ROI update as you type. Then ask the AI about risks, the strongest comps, or where to cut the budget.",
    image: summary,
    alt: "Deal summary with max offer, estimated profit, and an AI answer about the deal",
  },
];

export function ProductTour() {
  const [active, setActive] = useState(0);
  const step = STEPS[active];

  return (
    <div>
      <div role="tablist" aria-label="Product tour" className="mx-auto mb-6 grid max-w-3xl grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((s, i) => (
          <button
            key={s.id}
            role="tab"
            id={`tour-tab-${s.id}`}
            aria-selected={i === active}
            aria-controls="tour-panel"
            onClick={() => setActive(i)}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
              i === active ? "border-primary bg-primary text-primary-foreground shadow-sm" : "bg-background text-muted-foreground hover:text-foreground"
            }`}
          >
            <s.icon className="size-4" />
            {s.label}
          </button>
        ))}
      </div>

      <div id="tour-panel" role="tabpanel" aria-labelledby={`tour-tab-${step.id}`}>
        <div className="mx-auto mb-6 max-w-2xl text-center">
          <h3 className="text-xl font-semibold">{step.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
        </div>

        <div className="overflow-hidden rounded-2xl border bg-background shadow-xl">
          <div className="flex items-center gap-1.5 border-b bg-muted/50 px-4 py-2.5">
            <span className="size-2.5 rounded-full bg-red-400" />
            <span className="size-2.5 rounded-full bg-amber-400" />
            <span className="size-2.5 rounded-full bg-emerald-400" />
            <span className="ml-3 truncate rounded-md bg-background px-3 py-0.5 text-xs text-muted-foreground">domicomp-ai.com/app</span>
          </div>
          <a href={step.image.src} target="_blank" rel="noopener" title="Open full size">
            <Image
              key={step.id}
              src={step.image}
              alt={step.alt}
              placeholder="blur"
              sizes="(min-width: 1152px) 1152px, 100vw"
              className="h-auto w-full"
            />
          </a>
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Real screenshots from a sample deal. Tap the image to see it full size.
        </p>
      </div>
    </div>
  );
}
