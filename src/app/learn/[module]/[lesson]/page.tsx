import Link from "next/link";
import { notFound } from "next/navigation";
import { getLesson, lessonId, modules } from "@/content/curriculum";
import { lessonLoaders } from "@/content/lessonLoaders";
import { LessonFooter } from "@/components/lesson/LessonFooter";
import { LessonList } from "@/components/ui/LessonList";

export function generateStaticParams() {
  return modules.flatMap((m) => m.lessons.map((l) => ({ module: m.slug, lesson: l.slug })));
}

export async function generateMetadata({ params }: PageProps<"/learn/[module]/[lesson]">) {
  const { module: ms, lesson: ls } = await params;
  const found = getLesson(ms, ls);
  return { title: found ? `${found.lesson.title} — Late Apex` : "Lesson" };
}

export default async function LessonPage({ params }: PageProps<"/learn/[module]/[lesson]">) {
  const { module: ms, lesson: ls } = await params;
  const found = getLesson(ms, ls);
  if (!found) notFound();
  const { module: m, lesson, index, prev, next } = found;
  const id = lessonId(m.slug, lesson.slug);
  const loader = lessonLoaders[id];
  if (!loader) notFound();
  const { default: Content } = await loader();

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 grid lg:grid-cols-[minmax(0,1fr)_230px] gap-10">
      <article className="min-w-0">
        <div className="flex items-center gap-2 text-sm text-fg-muted">
          <Link href="/learn" className="hover:text-fg">Curriculum</Link>
          <span className="text-fg-faint">/</span>
          <Link href={`/learn/${m.slug}`} className="hover:text-fg">{m.title}</Link>
        </div>
        <div className="font-mono text-xs text-fg-faint mt-6">
          Lesson {index + 1} of {m.lessons.length} · {lesson.minutes} min
          {lesson.interactive && <span className="text-speed"> · ◆ {lesson.interactive}</span>}
        </div>
        <h1 className="display text-4xl sm:text-5xl mt-2 leading-[1]">{lesson.title}</h1>
        <p className="mt-4 text-lg text-fg-muted leading-relaxed">{lesson.summary}</p>

        <div className="lesson-prose prose prose-invert max-w-none mt-8">
          <Content />
        </div>

        <LessonFooter
          lessonId={id}
          moduleHref={`/learn/${m.slug}`}
          prev={prev && { href: `/learn/${m.slug}/${prev.slug}`, title: prev.title }}
          next={next && { href: `/learn/${m.slug}/${next.slug}`, title: next.title }}
        />
      </article>

      <aside className="hidden lg:block">
        <div className="sticky top-20">
          <div className="eyebrow mb-2">Module 0{m.number}</div>
          <LessonList module={m} current={lesson.slug} compact />
        </div>
      </aside>
    </main>
  );
}
