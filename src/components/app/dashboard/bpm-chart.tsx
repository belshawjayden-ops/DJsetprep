"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { BpmBucket } from "@/lib/domain/selectors";

export function BpmDistributionChart({ data }: { data: BpmBucket[] }) {
  return (
    <div className="h-[150px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: -26 }} barCategoryGap={3}>
          <XAxis
            dataKey="from"
            tick={{ fill: "#626a77", fontSize: 10, fontFamily: "var(--font-geist-mono)" }}
            axisLine={{ stroke: "#232830" }}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "#626a77", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgb(255 255 255 / 0.03)" }}
            contentStyle={{
              background: "#111418",
              border: "1px solid #2f353e",
              borderRadius: 4,
              fontSize: 12,
              color: "#f1f3f6",
            }}
            labelStyle={{ color: "#9098a6" }}
            labelFormatter={(_, payload) => {
              const p = payload?.[0]?.payload as BpmBucket | undefined;
              return p ? `${p.label} BPM` : "";
            }}
            formatter={(value) => [String(value), "Tracks"]}
          />
          <Bar dataKey="count" fill="#2f86ff" radius={[2, 2, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
