import { useEffect, useRef, useState } from "react";
import type { Edicao, TickerState } from "../types";
import TickerSkeleton from "./TickerSkeleton";

const MESES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatDate(iso: string): string {
  const [, m, d] = iso.split("-");
  const y = iso.split("-")[0];
  return `${MESES[parseInt(m, 10) - 1]} ${d}, ${y}`;
}

function TickerContent({ state }: { state: TickerState }) {
  if (state.status === "loading") {
    return <TickerSkeleton />;
  }
  if (state.status === "empty") {
    return (
      <p className="landing-ticker-empty">
        No verified items in this edition yet.
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <p className="landing-ticker-empty">
        Run <code>npm run boletim</code> to generate the edition.
      </p>
    );
  }
  if (state.status !== "ready") {
    return null;
  }
  const { noticia } = state;
  return (
    <>
      <span className="landing-ticker-meta">
        {noticia.municipio}, {noticia.uf} ·{" "}
        {formatDate(noticia.data)}
      </span>
      <h2 className="landing-ticker-title">
        {noticia.titulo_en || noticia.titulo}
      </h2>
      <p className="landing-ticker-lead">
        {noticia.resumo_en || noticia.lead}
      </p>
      {noticia.evidencia && (
        <blockquote className="landing-ticker-evidence" lang="pt-BR">
          {noticia.evidencia.slice(0, 180)}…
        </blockquote>
      )}
      <a
        className="landing-ticker-link"
        href={`../index.html?city=${noticia.municipio_id}`}
      >
        Open in edition →
      </a>
    </>
  );
}

export default function LiveTicker() {
  const [state, setState] = useState<TickerState>({ status: "idle" });
  const asideRef = useRef<HTMLElement>(null);
  const fetched = useRef(false);

  useEffect(() => {
    const el = asideRef.current;
    if (!el || fetched.current) return;

    const load = () => {
      if (fetched.current) return;
      fetched.current = true;
      setState({ status: "loading" });

      fetch("../edicao.json")
        .then((r) => {
          if (!r.ok) throw new Error("fetch failed");
          return r.json() as Promise<Edicao>;
        })
        .then((data) => {
          const items = data.noticias.filter((n) => !n.em_apuracao);
          if (!items.length) {
            setState({ status: "empty" });
            return;
          }
          setState({ status: "ready", noticia: items[0] });
        })
        .catch(() => setState({ status: "error" }));
    };

    if (!("IntersectionObserver" in window)) {
      load();
      return;
    }

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          load();
          obs.disconnect();
        }
      },
      { rootMargin: "120px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <aside
      ref={asideRef}
      className="landing-aside landing-aside--ticker"
      aria-labelledby="landing-preview-title"
    >
      <p id="landing-preview-title" className="landing-aside-label">
        Live from the gazette
      </p>
      <article className="landing-ticker" aria-live="polite">
        {state.status === "idle" ? <TickerSkeleton /> : <TickerContent state={state} />}
      </article>
      <p className="landing-aside-note">
        Source: Querido Diário / Open Knowledge Brasil (CC-BY)
      </p>
    </aside>
  );
}
