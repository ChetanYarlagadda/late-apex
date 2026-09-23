"use client";

import { useState } from "react";
import { progressActions, useProgress } from "@/lib/progress";
import { Button } from "@/components/ui/controls";

export type QuizQuestion = {
  q: string;
  options: string[];
  answer: number; // index into options
  why: string;
};

export function Quiz({ lessonId, questions }: { lessonId: string; questions: QuizQuestion[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(questions.map(() => null));
  const [submitted, setSubmitted] = useState(false);
  const progress = useProgress();
  const previous = progress.quiz[lessonId];

  const score = picked.filter((p, i) => p === questions[i].answer).length;
  const allAnswered = picked.every((p) => p !== null);

  return (
    <section className="not-prose my-10 rounded-2xl border border-line bg-bg-panel p-6">
      <div className="flex items-baseline justify-between gap-4 flex-wrap">
        <h3 className="display text-xl">Check yourself</h3>
        {previous && !submitted && (
          <span className="text-xs font-mono text-fg-muted">
            last time: {previous.score}/{previous.total}
          </span>
        )}
      </div>

      <ol className="mt-5 space-y-6">
        {questions.map((item, qi) => (
          <li key={qi}>
            <div className="text-fg font-medium">
              <span className="font-mono text-fg-faint mr-2">{qi + 1}.</span>
              {item.q}
            </div>
            <div className="mt-3 grid gap-2">
              {item.options.map((opt, oi) => {
                const chosen = picked[qi] === oi;
                const correct = item.answer === oi;
                let look = "border-line hover:border-line-strong";
                if (submitted) {
                  if (correct) look = "border-throttle/60 bg-throttle/10";
                  else if (chosen) look = "border-brake/60 bg-brake/10";
                  else look = "border-line opacity-60";
                } else if (chosen) look = "border-accent bg-accent-soft";
                return (
                  <button
                    key={oi}
                    type="button"
                    disabled={submitted}
                    onClick={() =>
                      setPicked((p) => p.map((v, i) => (i === qi ? oi : v)))
                    }
                    className={`text-left text-sm rounded-lg border px-3 py-2 transition-colors ${look}`}
                  >
                    <span className="font-mono text-fg-faint mr-2">
                      {String.fromCharCode(65 + oi)}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
            {submitted && (
              <p className="mt-2 text-sm text-fg-muted">
                <span className={picked[qi] === item.answer ? "text-throttle" : "text-brake"}>
                  {picked[qi] === item.answer ? "Correct. " : "Not quite. "}
                </span>
                {item.why}
              </p>
            )}
          </li>
        ))}
      </ol>

      <div className="mt-6 flex items-center gap-4 flex-wrap">
        {!submitted ? (
          <Button
            onClick={() => {
              setSubmitted(true);
              progressActions.recordQuiz(lessonId, score, questions.length);
            }}
            className={allAnswered ? "" : "opacity-50 pointer-events-none"}
          >
            Check answers
          </Button>
        ) : (
          <>
            <span className="font-mono text-fg">
              {score}/{questions.length}
            </span>
            <Button
              variant="ghost"
              onClick={() => {
                setSubmitted(false);
                setPicked(questions.map(() => null));
              }}
            >
              Try again
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
