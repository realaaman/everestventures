"use client";

import { useEffect, useRef } from "react";
import type * as THREE from "three";

// "Bloom", Visibloom's mascot: an original 3D flower-bud character drawn with
// three.js. Its petals open with the business's AI visibility (a closed bud
// when AI ignores you, full bloom when AI recommends you). It looks around
// while a scan runs, follows the pointer, and celebrates a good result.
//
// three.js is loaded on demand, only in the browser, so it never weighs on the
// first paint. Pauses when off screen or in a background tab; respects
// prefers-reduced-motion.

export type Mood = "scanning" | "low" | "mid" | "high";

type Props = { mood: Mood; openness: number; celebrate?: number; className?: string };

export function BloomMascot({ mood, openness, celebrate = 0, className = "" }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const state = useRef({ mood, openness, celebrate });
  useEffect(() => {
    state.current = { mood, openness, celebrate };
  }, [mood, openness, celebrate]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        el.dataset.nogl = "1";   // CSS fallback shows a flat bud
        return;
      }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
      camera.position.set(0, 0.55, 7.2);
      camera.lookAt(0, 0.35, 0);

      scene.add(new THREE.HemisphereLight(0xfff4e6, 0xd9c6ee, 1.6));
      const key = new THREE.DirectionalLight(0xffffff, 2.4);
      key.position.set(-3, 4, 5);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xffc49a, 1.4);
      rim.position.set(3, 2, -4);
      scene.add(rim);

      const mat = (color: number, extra: Partial<ConstructorParameters<typeof THREE.MeshPhysicalMaterial>[0]> = {}) =>
        new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: new THREE.Color(0xffffff), ...extra });

      const sphere = new THREE.SphereGeometry(1, 48, 48);
      const root = new THREE.Group();          // jumps / bobs
      const body = new THREE.Group();          // tilts / turns
      root.add(body);
      scene.add(root);

      // Body: a soft orange bud.
      const torso = new THREE.Mesh(sphere, mat(0xf2641e));
      torso.scale.set(1, 0.95, 0.92);
      body.add(torso);
      const belly = new THREE.Mesh(sphere, mat(0xff8a4c, { roughness: 0.5 }));
      belly.scale.set(0.62, 0.55, 0.3);
      belly.position.set(0, -0.32, 0.72);
      body.add(belly);

      // Face.
      const face = new THREE.Group();
      face.position.set(0, 0.12, 0);
      body.add(face);
      const white = mat(0xffffff, { roughness: 0.15, clearcoat: 1 });
      const black = mat(0x15130f, { roughness: 0.2, clearcoat: 1 });
      const eyes: { eye: THREE.Mesh; pupil: THREE.Mesh; base: THREE.Vector3 }[] = [];
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(sphere, white);
        eye.scale.set(0.2, 0.24, 0.12);
        eye.position.set(0.33 * s, 0.1, 0.84);
        const pupil = new THREE.Mesh(sphere, black);
        pupil.scale.set(0.11, 0.13, 0.06);
        const base = new THREE.Vector3(0.33 * s, 0.08, 0.95);
        pupil.position.copy(base);
        const shine = new THREE.Mesh(sphere, white);
        shine.scale.setScalar(0.035);
        shine.position.set(0.03, 0.05, 0.05);
        pupil.add(shine);
        shine.scale.set(0.035 / 0.11, 0.035 / 0.13, 0.035 / 0.06);
        face.add(eye, pupil);
        eyes.push({ eye, pupil, base });
        const cheek = new THREE.Mesh(sphere, mat(0xff9fb3, { roughness: 0.6, clearcoat: 0 }));
        cheek.scale.set(0.13, 0.07, 0.04);
        cheek.position.set(0.58 * s, -0.12, 0.74);
        face.add(cheek);
      }
      // Mouths: smile, worried, "o" (talking/scanning).
      const tube = (arc: number) => new THREE.TorusGeometry(0.15, 0.035, 12, 32, arc);
      const smile = new THREE.Mesh(tube(Math.PI), black);
      smile.rotation.z = Math.PI;
      smile.position.set(0, -0.12, 0.92);
      const frown = new THREE.Mesh(tube(Math.PI * 0.8), black);
      frown.rotation.z = Math.PI * 0.1;
      frown.position.set(0, -0.26, 0.9);
      const ooh = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.03, 12, 24), black);
      ooh.position.set(0, -0.18, 0.92);
      face.add(smile, frown, ooh);

      // Crown of petals: opens with visibility.
      const crown = new THREE.Group();
      crown.position.set(0, 0.86, 0);
      body.add(crown);
      const petals: THREE.Group[] = [];
      const petalGeo = new THREE.SphereGeometry(1, 32, 24);
      const colors = [0xe7d9f4, 0xfff1e6, 0xe7d9f4, 0xfff1e6, 0xe7d9f4, 0xfff1e6];
      colors.forEach((c, i) => {
        const pivot = new THREE.Group();
        pivot.rotation.y = (i / colors.length) * Math.PI * 2;
        const tilt = new THREE.Group();
        pivot.add(tilt);
        const p = new THREE.Mesh(petalGeo, mat(c, { roughness: 0.45 }));
        p.scale.set(0.24, 0.46, 0.1);
        p.position.set(0, 0.4, 0);
        tilt.add(p);
        crown.add(pivot);
        petals.push(tilt);
      });
      const heart = new THREE.Mesh(sphere, mat(0xffc23d, { roughness: 0.3 }));
      heart.scale.setScalar(0.2);
      heart.position.y = 0.08;
      crown.add(heart);

      // Leaf arms.
      const arms: THREE.Group[] = [];
      for (const s of [-1, 1]) {
        const g = new THREE.Group();
        g.position.set(0.92 * s, -0.2, 0.1);
        const leaf = new THREE.Mesh(sphere, mat(0x2e9e6b, { roughness: 0.4 }));
        leaf.scale.set(0.3, 0.12, 0.12);
        leaf.position.x = 0.22 * s;
        g.add(leaf);
        body.add(g);
        arms.push(g);
      }

      // Soft ground shadow.
      const shadowTex = (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 64;
        const g = c.getContext("2d")!;
        const grd = g.createRadialGradient(32, 32, 2, 32, 32, 32);
        grd.addColorStop(0, "rgba(21,19,15,.35)");
        grd.addColorStop(1, "rgba(21,19,15,0)");
        g.fillStyle = grd;
        g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
      })();
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = -1.02;
      scene.add(shadow);

      // Pointer tracking (eyes + a slight turn of the body).
      const look = new THREE.Vector2(0, 0);
      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        look.set(
          Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2))),
          Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2))),
        );
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      const resize = () => {
        const w = el.clientWidth || 1;
        const h = el.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      let visible = true;
      const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
      io.observe(el);

      const clock = new THREE.Clock();
      let open = state.current.openness;
      let lastCelebrate = state.current.celebrate;
      let party = 0;          // seconds of celebration left
      let blink = 0;
      let nextBlink = 2;
      let raf = 0;
      const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

      const frame = () => {
        raf = requestAnimationFrame(frame);
        if (!visible || document.hidden) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;
        const { mood: m, openness: target, celebrate: c } = state.current;
        if (c !== lastCelebrate) {
          lastCelebrate = c;
          party = 2.4;
        }
        const k = 1 - Math.pow(0.02, dt);

        // Petals: breathe while scanning, settle to the score when done.
        const want = m === "scanning" ? 0.35 + Math.sin(t * 2.2) * 0.18 : target;
        open = lerp(open, want, k * 0.6);
        petals.forEach((p, i) => {
          const wobble = reduced ? 0 : Math.sin(t * 3 + i) * 0.04;
          p.rotation.x = -0.05 + open * 1.35 + wobble;
        });
        crown.rotation.y += reduced ? 0 : dt * (m === "scanning" ? 1.6 : party > 0 ? 4 : 0.25);

        // Body: bob, look around while scanning, droop when invisible.
        const bob = reduced ? 0 : Math.sin(t * (m === "low" ? 1.4 : 2.4)) * (m === "low" ? 0.03 : 0.06);
        let jump = 0;
        if (party > 0 && !reduced) {
          party -= dt;
          const ph = ((2.4 - party) % 0.8) / 0.8;
          jump = Math.sin(ph * Math.PI) * 0.75;
        }
        root.position.y = bob + jump;
        const squash = 1 + (jump > 0 ? -0.04 : Math.max(0, -bob) * 0.6);
        torso.scale.set(1 / Math.sqrt(squash), 0.95 * squash, 0.92 / Math.sqrt(squash));
        shadow.scale.setScalar(1 - jump * 0.35);
        (shadow.material as THREE.MeshBasicMaterial).opacity = 1 - jump * 0.5;

        const scanTurn = m === "scanning" && !reduced ? Math.sin(t * 0.9) * 0.45 : 0;
        body.rotation.y = lerp(body.rotation.y, scanTurn + look.x * 0.35 + (party > 0 ? (2.4 - party) * Math.PI * 2 / 2.4 : 0), k);
        body.rotation.x = lerp(body.rotation.x, (m === "low" ? 0.18 : 0) + look.y * 0.12, k);
        body.rotation.z = lerp(body.rotation.z, m === "low" ? Math.sin(t * 0.7) * 0.05 : 0, k);

        // Arms: wave on celebration, flap gently otherwise.
        arms.forEach((a, i) => {
          const s = i === 0 ? -1 : 1;
          const wave = party > 0 ? Math.sin(t * 16) * 0.7 + 0.6 : m === "scanning" ? Math.sin(t * 4 + i) * 0.25 : m === "low" ? -0.5 : 0.15;
          a.rotation.z = lerp(a.rotation.z, s * wave, k);
        });

        // Eyes: follow the pointer (or scan around), blink now and then.
        const lx = m === "scanning" ? Math.sin(t * 1.3) * 0.7 : look.x;
        const ly = m === "scanning" ? Math.cos(t * 0.8) * 0.3 : look.y;
        eyes.forEach(({ eye, pupil, base }) => {
          pupil.position.set(base.x + lx * 0.07, base.y - ly * 0.06, base.z);
          nextBlink -= dt / 2;
          const bl = blink > 0 ? Math.abs(Math.cos((blink / 0.16) * Math.PI)) : 1;
          eye.scale.y = 0.24 * bl;
          pupil.scale.y = 0.13 * bl;
        });
        if (blink > 0) blink -= dt;
        if (nextBlink <= 0) {
          blink = 0.16;
          nextBlink = 2 + Math.random() * 3;
        }

        // Expression.
        smile.visible = m === "high" || m === "mid" || party > 0;
        frown.visible = m === "low" && party <= 0;
        ooh.visible = m === "scanning" && party <= 0;
        smile.scale.setScalar(m === "high" || party > 0 ? 1.2 : 0.8);

        renderer.render(scene, camera);
      };
      if (reduced) {
        frame();
        cancelAnimationFrame(raf);
      } else frame();

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        ro.disconnect();
        io.disconnect();
        scene.traverse((o) => {
          const mesh = o as THREE.Mesh;
          mesh.geometry?.dispose?.();
          const mm = mesh.material as THREE.Material | THREE.Material[] | undefined;
          (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach((x) => x.dispose());
        });
        shadowTex.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div
      ref={host}
      className={`bloom-host relative ${className}`}
      role="img"
      aria-label={mood === "scanning" ? "Bloom, our mascot, is checking the AI answers" : "Bloom, our mascot"}
    />
  );
}
