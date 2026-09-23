/**
 * Named sections of the Nordschleife, keyed by lap distance (metres from the
 * Assetto Corsa start line, which sits just before the T13 corner).
 *
 * Positions come from the curvature/elevation signature of the AC AI line
 * (see scripts/parse_ai_line.py).  `dir` is the turn direction as computed
 * from that line.  Notes are driving guidance for a first season on the
 * track — adjust them as your own telemetry tells you otherwise.
 */
export type Corner = {
  name: string;
  s: number;
  dir: "L" | "R" | "S"; // S = straight / crest / complex
  kind: "corner" | "complex" | "straight" | "crest";
  note: string;
};

export const nordschleifeCorners: Corner[] = [
  { name: "T13 (Tribüne 13)", s: 250, dir: "R", kind: "corner", note: "Tight right straight after the line. Late apex — the exit feeds a fast run to Hatzenbach." },
  { name: "Hatzenbach", s: 1050, dir: "S", kind: "complex", note: "Seven linked esses. Sacrifice the early ones; the line is set by the final right-hander onto the straight." },
  { name: "Hocheichen", s: 1620, dir: "R", kind: "corner", note: "Downhill right at the end of Hatzenbach. The car goes light — settle it before turn-in." },
  { name: "Quiddelbacher Höhe", s: 2100, dir: "S", kind: "crest", note: "Blind crest. Aim at the reference on the horizon, keep the wheel straight over the top." },
  { name: "Flugplatz", s: 2420, dir: "R", kind: "corner", note: "Fast right over a crest — the car lifts. Commit to a single steering input before the rise." },
  { name: "Schwedenkreuz", s: 3150, dir: "L", kind: "corner", note: "Flat-out-ish left kink at 230+ km/h. Turn in early and gently; a lift here unsettles the rear." },
  { name: "Aremberg", s: 3930, dir: "L", kind: "corner", note: "Brake hard downhill, 120° left. Exit speed matters: the Fuchsröhre plunge follows." },
  { name: "Fuchsröhre", s: 4600, dir: "S", kind: "straight", note: "The fox hole: a 80 m plunge and compression. Stay in the middle, let the car run." },
  { name: "Adenauer Forst", s: 5250, dir: "S", kind: "complex", note: "Left–tight right–left. Brake for the right, sacrifice the entry left, get a straight exit." },
  { name: "Metzgesfeld", s: 5800, dir: "L", kind: "corner", note: "Two fast lefts on a falling road. Second one tightens — leave margin." },
  { name: "Kallenhard", s: 6240, dir: "R", kind: "corner", note: "Blind right-hander. Late apex; the road drops away on exit." },
  { name: "Wehrseifen", s: 6530, dir: "L", kind: "corner", note: "Slowest section so far: tight downhill left. Trail-brake to the apex, patience on the throttle." },
  { name: "Breidscheid", s: 7460, dir: "R", kind: "corner", note: "Sharp right at the Adenau bridge — the town is a few metres away. Wide entry, wait for the exit." },
  { name: "Ex-Mühle", s: 7990, dir: "R", kind: "corner", note: "Lowest point of the lap. Uphill right — you can be aggressive on the throttle, the gradient helps grip." },
  { name: "Lauda-Links", s: 8180, dir: "L", kind: "corner", note: "Fast left — the 1976 crash site. Smooth hands, a small lift at most." },
  { name: "Bergwerk", s: 8990, dir: "L", kind: "corner", note: "Slow 100°+ corner before the long Kesselchen climb. Exit speed here is worth seconds." },
  { name: "Kesselchen", s: 9700, dir: "S", kind: "straight", note: "Long uphill sequence at 180–210 km/h. Learn each kink as a single steering input." },
  { name: "Klostertal", s: 10900, dir: "R", kind: "corner", note: "Fast right into the Steilstrecke section. Keep momentum for the climb to the Karussell." },
  { name: "Karussell", s: 11670, dir: "L", kind: "corner", note: "The banked concrete bowl. Drop in on the inside, hold the bank all the way round, unwind slowly on the exit." },
  { name: "Hohe Acht", s: 12100, dir: "R", kind: "corner", note: "Tight uphill right at the highest part of the return leg. Short-shift on the exit to avoid wheelspin." },
  { name: "Hedwigshöhe", s: 12910, dir: "L", kind: "corner", note: "Fast left over a crest — straight wheel over the top." },
  { name: "Wippermann", s: 13080, dir: "S", kind: "complex", note: "Right–left–right, downhill. Line up the last right; the others are set-up corners." },
  { name: "Eschbach", s: 13820, dir: "L", kind: "corner", note: "Medium left onto the Brünnchen approach. Early throttle, use all the road on exit." },
  { name: "Brünnchen", s: 14090, dir: "R", kind: "corner", note: "Famous spectator corner: two rights, the second uphill. Sacrifice the first, drive the second." },
  { name: "Eiskurve", s: 14270, dir: "L", kind: "corner", note: "Shaded 'ice corner' — often less grip. Earlier braking, softer inputs." },
  { name: "Pflanzgarten", s: 14500, dir: "S", kind: "complex", note: "Jumps and a fast left–right. Land with the wheels straight before turning." },
  { name: "Sprunghügel", s: 14760, dir: "R", kind: "corner", note: "Jump hill: a right-hander over a rise. Brake before the crest, not on it." },
  { name: "Stefan-Bellof-S", s: 15360, dir: "S", kind: "complex", note: "Fast left–right named for the 1983 lap record. One flowing input." },
  { name: "Schwalbenschwanz", s: 16740, dir: "R", kind: "corner", note: "'Swallow tail' — a fast right then the banked Kleines Karussell. Set up wide for the bank." },
  { name: "Kleines Karussell", s: 16990, dir: "R", kind: "corner", note: "Small banked right. Same technique as the big one, but faster." },
  { name: "Galgenkopf", s: 17400, dir: "R", kind: "corner", note: "Long right onto Döttinger Höhe — the most important exit on the lap. Late apex, full throttle as early as you dare." },
  { name: "Döttinger Höhe", s: 18800, dir: "S", kind: "straight", note: "2.2 km straight, 250+ km/h in a GT car. Breathe. Check mirrors, check tyre temps." },
  { name: "Antoniusbuche", s: 20350, dir: "L", kind: "corner", note: "Fast left kink under the bridge at the end of the straight. Flat in most cars." },
  { name: "Tiergarten", s: 20500, dir: "S", kind: "corner", note: "Brake zone from 250 km/h for the Hohenrain chicane. The bump on entry upsets the car under braking." },
  { name: "Hohenrain", s: 20680, dir: "S", kind: "complex", note: "Left–right–left chicane before the line. Straight-line the middle as far as the kerbs allow." },
];
