/* eslint-disable @next/next/no-img-element */
import type { CustomBlock } from "@/lib/sites/types";
import { Icon } from "./parts";

// Sections a client adds from the studio's library. They borrow the design's
// colours and fonts (CSS variables), so they always match the rest of the site.

/** YouTube / Vimeo links → their embed URL. Anything else isn't embedded. */
export function videoEmbed(url: string) {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}

const paras = (s: string) => s.split(/\n{2,}|\n/).filter((p) => p.trim());

export function CustomBlockView({ b, path, cta }: { b: CustomBlock; path: string; cta: React.ReactNode }) {
  const e = (f: string) => ({ "data-vb-edit": `${path}.${f}` });
  switch (b.type) {
    case "text":
      return (
        <section className="vb-wrap vb-blk vb-blk-text rv">
          <h2 {...e("title")}>{b.title}</h2>
          <div {...e("body")} data-vb-multiline>{paras(b.body).map((p, i) => <p key={i}>{p}</p>)}</div>
        </section>
      );
    case "imageText":
      return (
        <section className={`vb-wrap vb-blk vb-blk-it rv ${b.flip ? "flip" : ""}`}>
          <div className="vb-blk-media" data-vb-media={`${path}.image`}>
            {b.image ? <img src={b.image} alt={b.title} loading="lazy" /> : <div className="vb-blk-ph"><Icon name="plus" size={28} /><span>Add a photo</span></div>}
          </div>
          <div>
            <h2 {...e("title")}>{b.title}</h2>
            <div {...e("body")} data-vb-multiline>{paras(b.body).map((p, i) => <p key={i}>{p}</p>)}</div>
          </div>
        </section>
      );
    case "gallery":
      return (
        <section className="vb-wrap vb-blk rv">
          {b.title && <h2 {...e("title")}>{b.title}</h2>}
          <div className="vb-blk-gallery" data-vb-media={`${path}.images`}>
            {b.images.length ? b.images.map((src, i) => <img key={i} src={src} alt={`${b.title || "Photo"} ${i + 1}`} loading="lazy" />) : [0, 1, 2].map((i) => <div key={i} className="vb-blk-ph"><Icon name="plus" size={24} /><span>Add photos</span></div>)}
          </div>
        </section>
      );
    case "video": {
      const src = videoEmbed(b.url);
      return (
        <section className="vb-wrap vb-blk rv">
          {b.title && <h2 {...e("title")}>{b.title}</h2>}
          <div className="vb-blk-video">
            {src ? <iframe src={src} title={b.title || "Video"} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /> : <div className="vb-blk-ph"><span>Paste a YouTube or Vimeo link</span></div>}
          </div>
        </section>
      );
    }
    case "banner":
      return (
        <section className="vb-blk-banner rv">
          <div className="vb-wrap">
            <h2 {...e("title")}>{b.title}</h2>
            {b.body && <p {...e("body")}>{b.body}</p>}
            {b.link ? <a className="vb-btn vb-btn-inv" href={b.link} rel="noopener">{b.button}</a> : cta}
          </div>
        </section>
      );
    case "list":
      return (
        <section className="vb-wrap vb-blk rv">
          <h2 {...e("title")}>{b.title}</h2>
          <ul className="vb-blk-list">
            {b.items.map((it, i) => (
              <li key={i}>
                <div><b {...e(`items.${i}.name`)}>{it.name}</b>{it.detail && <span {...e(`items.${i}.detail`)}>{it.detail}</span>}</div>
                {it.price && <em {...e(`items.${i}.price`)}>{it.price}</em>}
              </li>
            ))}
          </ul>
        </section>
      );
    case "steps":
      return (
        <section className="vb-wrap vb-blk rv">
          <h2 {...e("title")}>{b.title}</h2>
          <ol className="vb-blk-steps">
            {b.items.map((it, i) => (
              <li key={i}><span>{i + 1}</span><b {...e(`items.${i}.name`)}>{it.name}</b><p {...e(`items.${i}.detail`)}>{it.detail}</p></li>
            ))}
          </ol>
        </section>
      );
  }
}
