import type { CSSProperties } from "react";
import { inkOn, isHex } from "@/lib/sites/sections";
import { paletteOf } from "@/lib/sites/themes";
import type { TemplateId } from "@/lib/sites/types";
import { Atelier } from "./atelier";
import { Clarity } from "./clarity";
import { Forge } from "./forge";
import { Hearth } from "./hearth";
import type { SiteProps } from "./parts";

const VIEWS: Record<TemplateId, (p: SiteProps) => React.ReactNode> = { atelier: Atelier, clarity: Clarity, forge: Forge, hearth: Hearth };

/** Render a site in its chosen design and palette (overrides are for the dashboard's previews). */
export function SiteView(props: SiteProps & { template?: TemplateId; palette?: string }) {
  const template = props.template ?? props.site.template;
  const pal = paletteOf(template, props.palette ?? props.site.palette);
  const accent = props.site.content.style?.accent;
  const vars = isHex(accent) ? { ...pal.vars, accent, accentInk: inkOn(accent) } : pal.vars;
  const style = Object.fromEntries(Object.entries(vars).map(([k, v]) => [`--${k}`, v])) as CSSProperties;
  const View = VIEWS[template] ?? Atelier;
  return (
    <div className={`vb-site tpl-${template} pal-${pal.id}`} style={style}>
      <View {...props} />
    </div>
  );
}
