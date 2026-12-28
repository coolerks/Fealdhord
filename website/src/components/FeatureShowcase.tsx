'use client';

import { useState } from 'react';
import { RealAppEmbed, type DemoScene, type TodayStyle } from '@/components/RealAppEmbed';
import {
  InkVignetteBamboo,
  InkVignetteBoat,
  InkVignetteEnso,
  InkVignetteMist,
} from '@/components/InkWashArtwork';
import { i18n, type Locale } from '@/lib/i18n';
import { formatMessage, getMessages } from '@/i18n';

interface WorkflowStep {
  num: string;
  id: string;
  shortTitle: string;
  title: string;
  scene: DemoScene;
  todayStyle?: TodayStyle;
  Art: typeof InkVignetteMist;
  desc: string;
  notes: string[];
}

export function FeatureShowcase({ locale = i18n.defaultLanguage }: { locale?: Locale }) {
  const m = getMessages(locale);

  const steps: WorkflowStep[] = [
    {
      num: m.wf1Num,
      id: 'today',
      shortTitle: m.wf1Short,
      title: m.wf1Title,
      scene: 'today',
      todayStyle: 'editorial',
      Art: InkVignetteMist,
      desc: m.wf1Desc,
      notes: [m.wf1Note1, m.wf1Note2, m.wf1Note3],
    },
    {
      num: m.wf2Num,
      id: 'category',
      shortTitle: m.wf2Short,
      title: m.wf2Title,
      scene: 'category',
      Art: InkVignetteBamboo,
      desc: m.wf2Desc,
      notes: [m.wf2Note1, m.wf2Note2, m.wf2Note3],
    },
    {
      num: m.wf3Num,
      id: 'reader',
      shortTitle: m.wf3Short,
      title: m.wf3Title,
      scene: 'reader',
      Art: InkVignetteBoat,
      desc: m.wf3Desc,
      notes: [m.wf3Note1, m.wf3Note2, m.wf3Note3],
    },
    {
      num: m.wf4Num,
      id: 'chat',
      shortTitle: m.wf4Short,
      title: m.wf4Title,
      scene: 'chat',
      Art: InkVignetteEnso,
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
      className="mx-auto w-full max-w-[1200px] px-5 py-24 sm:px-8 sm:py-32"
    >
      <div className="flex flex-col gap-8 border-b border-[var(--ink-line)] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5 text-xs tracking-[0.16em] text-[var(--ink-faint)]">
            <span className="ink-seal size-5 font-ink text-[11px] font-semibold">
              {m.workflowSeal}
            </span>
            <span className="font-ink">{m.workflowEyebrow}</span>
          </div>
          <h2 className="font-ink mt-3 text-3xl font-semibold tracking-[0.04em] text-[var(--ink-charcoal)] sm:text-4xl">
            {m.workflowHeading}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label={m.workflowTablist}
          className="flex flex-wrap items-center gap-x-7 gap-y-2"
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
                className={`relative pb-2 font-ink text-sm tracking-[0.08em] transition-colors ${
                  selected
                    ? 'text-[var(--ink-charcoal)] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-[1.5px] after:bg-[var(--ink-seal)]'
                    : 'text-[var(--ink-faint)] hover:text-[var(--ink-charcoal)]'
                }`}
              >
                <span className="mr-1.5 text-xs opacity-65">{step.num}</span>
                <span>{step.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-start">
        <div className="flex flex-col lg:col-span-4 lg:pr-4">
          <div className="mb-6 border-b border-[var(--ink-line)] pb-6">
            <ActiveArt className="block h-[126px] w-full" />
          </div>

          <div className="flex items-center gap-2 font-ink text-xs tracking-[0.16em] text-[var(--ink-indigo)]">
            <span>{formatMessage(m.workflowStepPrefix, { num: active.num })}</span>
          </div>
          <h3 className="font-ink mt-2 text-2xl font-semibold tracking-[0.03em] text-[var(--ink-charcoal)]">
            {active.title}
          </h3>
          <p className="mt-4 text-sm leading-[1.85] text-[var(--ink-muted)]">
            {active.desc}
          </p>

          <ul className="mt-7 space-y-3 border-l border-[var(--ink-line-strong)] pl-4">
            {active.notes.map((n) => (
              <li
                key={n}
                className="text-xs leading-relaxed tracking-wide text-[var(--ink-heavy)]"
              >
                {n}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-8">
          <RealAppEmbed
            variant="ink"
            locale={locale}
            embedMode="panel"
            scene={active.scene}
            todayStyle={active.todayStyle ?? 'bento'}
            clickToInteract
            height={620}
            title={active.title}
          />
        </div>
      </div>
    </section>
  );
}
