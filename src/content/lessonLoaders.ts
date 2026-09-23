import type { ComponentType } from "react";

/**
 * Lesson slug -> MDX module.  Server-only: the lesson page awaits the import
 * so each lesson is its own code-split chunk.
 */
export const lessonLoaders: Record<string, () => Promise<{ default: ComponentType }>> = {
  "cornering/the-racing-line": () => import("./cornering/01-the-racing-line.mdx"),
  "cornering/corner-phases-and-the-apex": () => import("./cornering/02-corner-phases-and-the-apex.mdx"),
  "cornering/braking-and-trail-braking": () => import("./cornering/03-braking-and-trail-braking.mdx"),
  "cornering/weight-transfer": () => import("./cornering/04-weight-transfer.mdx"),
  "cornering/vision-and-the-nordschleife": () => import("./cornering/05-vision-and-the-nordschleife.mdx"),
  "powertrain/four-stroke-engine": () => import("./powertrain/01-four-stroke-engine.mdx"),
};
