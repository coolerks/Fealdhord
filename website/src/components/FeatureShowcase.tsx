'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { RealAppEmbed, type DemoScene, type TodayStyle } from '@/components/RealAppEmbed';
import {
  SpotAiStudio,
  SpotBilingualBook,
  SpotOverviewCards,
  SpotTodayDesk,
} from '@/components/EditorialIllustrations';
import { i18n, type Locale } from '@/lib/i18n';
import { getMessages } from '@/i18n';

interface WorkflowStep {
  num: string;
  id: string;
  shortTitle: string;
  title: string;
  scene: DemoScene;
  todayStyle?: TodayStyle;
  Art: typeof SpotTodayDesk;
  desc: string;
  notes: string[];
}

export function FeatureShowcase({ locale = i18n.defaultLanguage }: { locale?: Locale }) {
  const m = getMessages(locale);

  const steps: WorkflowStep[] = [
    {
      num: '01',
      id: 'today',
      shortTitle: m.wf1Short,
      title: m.wf1Title,
      scene: 'today',
      todayStyle: 'editorial',
      Art: SpotTodayDesk,
      desc: m.wf1Desc,
      notes: [m.wf1Note1, m.wf1Note2, m.wf1Note3],
    },
    {
      num: '02',
      id: 'category',
      shortTitle: m.wf2Short,
      title: m.wf2Title,
      scene: 'category',
      Art: SpotOverviewCards,
      desc: m.wf2Desc,
      notes: [m.wf2Note1, m.wf2Note2, m.wf2Note3],
    },
    {
      num: '03',
      id: 'reader',
      shortTitle: m.wf3Short,
      title: m.wf3Title,
      scene: 'reader',
      Art: SpotBilingualBook,
      desc: m.wf3Desc,
      notes: [m.wf3Note1, m.wf3Note2, m.wf3Note3],
    },
    {
      num: '04',
      id: 'chat',
      shortTitle: m.wf4Short,
      title: m.wf4Title,
      scene: 'chat',
      Art: SpotAiStudio,
      desc: m.wf4Desc,
      notes: [m.wf4Note1, m.wf4Note2, m.wf4Note3],
    },
  ];

  const [activeId, setActiveId] = useState<string>('today');
  const active = steps.find((s) => s.id === activeId) ?? steps[0];
  const ActiveArt = active.Art;

  return (
    <section
      id="workflow"
      className="mx-auto w-full max-w-[1160px] px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.06em] uppercase text-[var(--fh-accent)]">
            {m.workflowEyebrow}
          </p>
          <h2 className="font-editorial mt-2.5 text-3xl font-semibold tracking-[-0.02em] text-[var(--fh-ink)] sm:text-4xl">
            {m.workflowHeading}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label={m.workflowTablist}
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--fh-border)] bg-[var(--fh-subtle)] p-1"
        >
          {steps.map((step) => {
            const selected = step.id === active.id;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(step.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all ${
                  selected
                    ? 'bg-[var(--fh-surface)] text-[var(--fh-ink)] shadow-xs ring-1 ring-[var(--fh-border-strong)]'
                    : 'text-[var(--fh-muted)] hover:text-[var(--fh-ink)]'
                }`}
              >
                <span className="font-mono text-[11px] opacity-60">{step.num}</span>
                <span>{step.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="flex flex-col lg:col-span-4 lg:pt-2 lg:pr-4">
          <div className="mb-6 flex h-[112px] items-center justify-start rounded-2xl border border-[var(--fh-border)] bg-[var(--fh-subtle)]/55 px-5">
            <ActiveArt className="h-[92px] w-[144px]" />
          </div>

          <span className="inline-flex w-fit items-center rounded-md bg-[var(--fh-accent-soft)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--fh-accent)]">
            {active.num}
          </span>
          <h3 className="mt-3 text-2xl font-semibold tracking-[-0.015em] text-[var(--fh-ink)]">
            {active.title}
          </h3>
          <p className="mt-3 text-[14.5px] leading-[1.75] text-[var(--fh-muted)]">
            {active.desc}
          </p>

          <ul className="mt-6 space-y-3 border-t border-[var(--fh-border)] pt-6">
            {active.notes.map((n) => (
              <li
                key={n}
                className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[var(--fh-ink-2)]"
              >
                <Check className="mt-0.5 size-4 shrink-0 text-[var(--fh-accent)]" />
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-8">
          <RealAppEmbed
            variant="showcase"
            locale={locale}
            embedMode="panel"
            scene={active.scene}
            todayStyle={active.todayStyle ?? 'bento'}
            clickToInteract
            height={610}
            title={active.title}
          />
        </div>
      </div>
    </section>
  );
}
