import type { CSSProperties } from "react";
import { PRESET_IDS, RECIPES, isPreset, type Recipe } from "@/lib/sites/presets";
import { FONTS, inkOn, isHex } from "@/lib/sites/sections";
import { paletteOf } from "@/lib/sites/themes";
import type { TemplateId } from "@/lib/sites/types";
import { Atelier } from "./atelier";
import { Clarity } from "./clarity";
import { makeCompose } from "./compose";
import { Forge } from "./forge";
import { Hearth } from "./hearth";
import type { SiteProps } from "./parts";

const VIEWS = {
  atelier: Atelier,
  clarity: Clarity,
  forge: Forge,
  hearth: Hearth,
  ...Object.fromEntries(PRESET_IDS.map((id) => [id, makeCompose(id)])),
} as Record<TemplateId, (p: SiteProps) => React.ReactNode>;

/** Render a site in its chosen design and palette (overrides are for the dashboard's previews). */
export function SiteView(props: SiteProps & { template?: TemplateId; palette?: string }) {
  const template = props.template ?? props.site.template;
  const pal = paletteOf(template, props.palette ?? props.site.palette);
  const accent = props.site.content.style?.accent;
  const vars = isHex(accent) ? { ...pal.vars, accent, accentInk: inkOn(accent) } : pal.vars;
  const st = props.site.content.style;
  const font = st?.font && FONTS[st.font];
  const recipe: Recipe | null = isPreset(template) ? RECIPES[template] : null;
  // Library designs: their type, shapes and texture travel as variables and classes.
  const kit = recipe
    ? {
        "--display": recipe.display,
        "--body": recipe.body,
        "--r": `${recipe.radius}px`,
        "--hw": String(recipe.head.weight),
        "--ht": recipe.head.tracking,
        "--hs": String(recipe.head.scale ?? 1),
      }
    : {};
  const style = {
    ...Object.fromEntries(Object.entries(vars).map(([k, v]) => [`--${k}`, v])),
    ...kit,
    ...(font ? { "--display": font.display, "--body": font.body } : {}),
  } as CSSProperties;
  const View = VIEWS[template] ?? Atelier;
  const buttons = st?.buttons ?? recipe?.btn;
  const kitClass = recipe
    ? ` cx cx-sh-${recipe.shadow} cx-tx-${recipe.texture} cx-edge-${recipe.edge} cx-eb-${recipe.eyebrow}${recipe.head.upper ? " cx-up" : ""}${recipe.head.italic ? " cx-it" : ""}${recipe.motion ? " cx-3d" : ""}`
    : "";
  // Uploaded photos come first: the hero, then the gallery, then Google's.
  const m = props.site.content.media;
  const google = props.photos;
  const first = m?.hero ?? google[0];
  const rest = [...(m?.gallery ?? []), ...google.slice(m?.hero ? 0 : 1)];
  const photos = first ? [first, ...rest] : rest;
  return (
    <div className={`vb-site tpl-${template} pal-${pal.id}${kitClass}${buttons ? ` vb-btn-${buttons}` : ""}`} style={style}>
      <View {...props} photos={photos} />
    </div>
  );
}
