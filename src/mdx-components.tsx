import type { MDXComponents } from "mdx/types";
import { Callout } from "@/components/lesson/Callout";
import { Quiz } from "@/components/lesson/Quiz";
import { Exercise } from "@/components/lesson/Exercise";
import { CornerSim } from "@/components/interactives/CornerSim";
import { FrictionCircle } from "@/components/interactives/FrictionCircle";
import { WeightTransfer } from "@/components/interactives/WeightTransfer";
import { EngineLab } from "@/components/interactives/EngineLab";
import { LapExplorer } from "@/components/interactives/LapExplorer";
import { Figure } from "@/components/lesson/Figure";

/**
 * Every component listed here is usable inside any .mdx lesson without an
 * import line — e.g. `<CornerSim preset="lateApex" />`.
 */
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    Callout,
    Quiz,
    Exercise,
    Figure,
    CornerSim,
    FrictionCircle,
    WeightTransfer,
    EngineLab,
    LapExplorer,
    ...components,
  };
}
