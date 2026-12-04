"use client";

import React from "react";
import { ChartDatum, ProjectProgressDatum } from "@/lib/analytics";
import { Card } from "@/components/ui/Primitives";

export function DonutStatusChart({
  title,
  subtitle,
  data,
  centerLabel,
  centerValue,
}: {
  title: string;
  subtitle?: string;
  data: ChartDatum[];
  centerLabel: string;
  centerValue: string;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segments = data.reduce<
    Array<ChartDatum & { dashLength: number; dashOffset: number }>
  >((acc, item) => {
    const prevUsed = acc.reduce((s, x) => s + x.dashLength, 0);
    const dashLength = total > 0 ? (item.value / total) * circumference : 0;
    acc.push({
      ...item,
      dashLength,
      dashOffset: -prevUsed,
    });
    return acc;
  }, []);

  return (
    <Card className="p-5">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>

      {total === 0 ? (
        <div className="flex h-44 items-center justify-center text-sm text-slate-400">
          No task records available yet.
        </div>
      ) : (
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative h-40 w-40 shrink-0">
            <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="16"
              />
              {segments.map(
                (seg) =>
                  seg.value > 0 && (
                    <circle
                      key={seg.key}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={`${seg.dashLength} ${circumference}`}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                    />
                  )
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-bold text-slate-900">
                {centerValue}
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                {centerLabel}
              </span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-2.5">
            {data.map((item) => {
              const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-700">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {item.value}
                    </span>
                    <span className="w-9 text-right text-xs text-slate-400">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}

export function HorizontalBarChart({
  title,
  subtitle,
  data,
}: {
  title: string;
  subtitle?: string;
  data: ChartDatum[];
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card className="p-5">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>

      {total === 0 ? (
        <div className="flex h-44 items-center justify-center text-sm text-slate-400">
          No data to display.
        </div>
      ) : (
        <div className="space-y-3.5">
          {data.map((item) => {
            const widthPct = Math.round((item.value / maxVal) * 100);
            return (
              <div key={item.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-semibold text-slate-900">
                    {item.value} tasks
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${item.value > 0 ? Math.max(widthPct, 4) : 0}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export function ProjectCompletionChart({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle?: string;
  items: ProjectProgressDatum[];
}) {
  return (
    <Card className="p-5">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>

      {items.length === 0 ? (
        <div className="flex h-36 items-center justify-center text-sm text-slate-400">
          No projects assigned yet.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((proj) => (
            <div key={proj.projectId} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 truncate">
                  <span className="mr-1.5 font-mono font-semibold text-indigo-600">
                    {proj.code}
                  </span>
                  <span className="font-medium text-slate-800">{proj.name}</span>
                </div>
                <div className="shrink-0 text-right">
                  <span className="font-semibold text-slate-900">
                    {proj.percentage}%
                  </span>
                  <span className="ml-1.5 text-slate-400">
                    ({proj.completed}/{proj.total})
                  </span>
                </div>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${proj.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
