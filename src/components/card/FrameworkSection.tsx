import { readFileSync } from "node:fs";
import path from "node:path";
import { frameworkCatalog, type Framework } from "@/lib/frameworks";
import type { PrimerTheme } from "@/lib/primer-themes";
import { Icon } from "../Icon";

// Inline local artwork keeps image generation independent of icon CDNs.
const icons = new Map<string, string>(frameworkCatalog.map(({ id, color }) => [id,
  `data:image/svg+xml;base64,${Buffer.from(readFileSync(path.join(process.cwd(), "public/frameworks", `${id}.svg`), "utf8").replace("<svg ", `<svg fill="${color}" `)).toString("base64")}`,
]));

export function FrameworkSection({ frameworks, repositories, theme: t }: {
  frameworks: Framework[]; repositories: number; theme: PrimerTheme;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", marginTop: 20, paddingTop: 16, borderTop: `1px solid ${t.borderDefault}`, gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11, fontWeight: 600 }}>
          <Icon name="package" size={14} color={t.accent} />
          <span>FRAMEWORKS & LIBRARIES</span>
        </div>
        <span style={{ fontSize: 10, color: t.fgMuted }}>Top 5 · public repositories</span>
      </div>
      {frameworks.length === 0 ? (
        <div style={{ display: "flex", alignItems: "center", height: 120, color: t.fgMuted, fontSize: 12 }}>
          No supported dependencies found in root manifests or lockfiles.
        </div>
      ) : frameworks.map((f) => (
        <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 12, height: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 24, height: 24, borderRadius: 5, background: "#ffffff" }}>
            <img src={icons.get(f.id)} width={16} height={16} alt="" />
          </div>
          <span style={{ width: 102, fontSize: 11 }}>{f.name}</span>
          <div style={{ display: "flex", flexGrow: 1, height: 6, borderRadius: 3, overflow: "hidden", background: t.bgMuted }}>
            <div style={{ display: "flex", width: `${Math.min(100, f.repositories / Math.max(1, repositories) * 100)}%`, height: 6, background: f.color }} />
          </div>
          <span style={{ display: "flex", justifyContent: "flex-end", width: 60, fontSize: 10, fontFamily: "Mono", color: t.fgMuted }}>{f.repositories} repos</span>
          <span style={{ display: "flex", justifyContent: "flex-end", width: 34, fontSize: 10, fontFamily: "Mono", color: t.fgMuted }}>{Math.round(f.repositories / Math.max(1, repositories) * 100)}%</span>
        </div>
      ))}
      <span style={{ fontSize: 9, color: t.fgMuted }}>Repository adoption · includes development and indirect dependencies</span>
    </div>
  );
}
