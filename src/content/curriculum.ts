/**
 * The curriculum registry.
 *
 * Why a registry instead of reading the filesystem?  Next's App Router needs to
 * know every lesson at build time (generateStaticParams), and an explicit map
 * keeps the import paths static so the bundler can code-split each lesson.
 * Adding a lesson = write the .mdx file, add its metadata here, and register
 * the import in lessonLoaders.ts (kept separate so client components can use
 * this metadata without pulling every lesson into their bundle).
 */

export type LessonMeta = {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  /** Which interactive the lesson features (shown as a badge). */
  interactive?: string;
};

export type ModuleMeta = {
  slug: string;
  number: number;
  title: string;
  tagline: string;
  description: string;
  status: "live" | "soon";
  lessons: LessonMeta[];
  /** For modules not written yet: what is planned. */
  planned?: string[];
};

export const modules: ModuleMeta[] = [
  {
    slug: "cornering",
    number: 1,
    title: "Cornering & the Racing Line",
    tagline: "Where lap time is actually made",
    description:
      "Why the racing line exists, how a corner is split into phases, where to brake and how to release it, and how weight moves the grip around the car.",
    status: "live",
    lessons: [
      {
        slug: "the-racing-line",
        title: "Why the racing line exists",
        summary:
          "Grip is finite, so radius is speed. Bend a corner into the biggest radius the road allows and you go faster for free.",
        minutes: 12,
        interactive: "3D Corner Simulator",
      },
      {
        slug: "corner-phases-and-the-apex",
        title: "Corner phases and the apex",
        summary:
          "Entry, apex, exit. Early vs late apex, and why the corner that leads onto a long straight is the one you get right first.",
        minutes: 14,
        interactive: "3D Corner Simulator",
      },
      {
        slug: "braking-and-trail-braking",
        title: "Braking and trail braking",
        summary:
          "Threshold braking, braking markers, and the friction circle — the one diagram that explains why you release the brake as you turn.",
        minutes: 15,
        interactive: "Friction Circle",
      },
      {
        slug: "weight-transfer",
        title: "Weight transfer",
        summary:
          "Every pedal and steering input moves load between the four tyres, and load is grip. This is why smooth is fast.",
        minutes: 12,
        interactive: "Weight Transfer Lab",
      },
      {
        slug: "vision-and-the-nordschleife",
        title: "Vision, references and the Nordschleife",
        summary:
          "Look where you want to go, build reference points, and a practice plan for learning 20.8 km of corners in chunks.",
        minutes: 10,
        interactive: "Nürburgring Lap Explorer",
      },
    ],
  },
  {
    slug: "powertrain",
    number: 2,
    title: "Engines & Drivetrain",
    tagline: "What actually pushes you down Döttinger Höhe",
    description:
      "How a four-stroke engine turns fuel into torque, why power peaks where it does, and how gears, differentials and turbos change what you feel.",
    status: "live",
    lessons: [
      {
        slug: "four-stroke-engine",
        title: "The four-stroke engine, in 3D",
        summary:
          "Intake, compression, power, exhaust — watch the pistons, crank and valves do it, then read a torque curve like a driver.",
        minutes: 14,
        interactive: "3D Engine Lab",
      },
    ],
    planned: [
      "Torque vs power, and where to shift",
      "Gearing: ratios, final drive and top speed",
      "Turbocharging, lag and boost",
      "Differentials: open, LSD and torque vectoring",
      "Drivetrain layouts: FR, FF, MR, AWD and how each corners",
    ],
  },
  {
    slug: "dynamics",
    number: 3,
    title: "Vehicle Dynamics",
    tagline: "Tyres, slip and the physics of grip",
    description:
      "Slip angle, the tyre's grip curve, understeer and oversteer, and what suspension setup actually changes.",
    status: "soon",
    lessons: [],
    planned: [
      "The tyre: slip angle and the grip curve",
      "Understeer, oversteer and how to catch a slide",
      "Suspension: springs, dampers and roll bars",
      "Setup basics for Assetto Corsa: pressures, camber, toe",
      "Tyre temperature and pressure windows",
    ],
  },
  {
    slug: "aero",
    number: 4,
    title: "Aerodynamics",
    tagline: "Downforce, drag and dirty air",
    description:
      "Why wings work, the downforce/drag trade-off, ground effect, and why following a car closely makes yours slide.",
    status: "soon",
    lessons: [],
    planned: [
      "Lift, downforce and the angle of attack",
      "Drag and the top-speed trade-off",
      "Ground effect and diffusers",
      "Aero balance and high-speed handling",
      "Dirty air, slipstream and DRS",
    ],
  },
];

export function getModule(slug: string) {
  return modules.find((m) => m.slug === slug);
}

export function getLesson(moduleSlug: string, lessonSlug: string) {
  const mod = getModule(moduleSlug);
  if (!mod) return undefined;
  const index = mod.lessons.findIndex((l) => l.slug === lessonSlug);
  if (index < 0) return undefined;
  return {
    module: mod,
    lesson: mod.lessons[index],
    index,
    prev: index > 0 ? mod.lessons[index - 1] : undefined,
    next: index < mod.lessons.length - 1 ? mod.lessons[index + 1] : undefined,
  };
}

export const lessonId = (moduleSlug: string, lessonSlug: string) =>
  `${moduleSlug}/${lessonSlug}`;

export const totalLessons = modules.reduce((n, m) => n + m.lessons.length, 0);
