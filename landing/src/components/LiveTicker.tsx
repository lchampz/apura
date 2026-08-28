import { useEffect, useState } from "react";
import type { Edicao, TickerState } from "../types";

const MESES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${MESES[parseInt(m, 10) - 1]} ${d}, ${y}`;
}

export default function LiveTicker() {
  const [state, setState] = useState<TickerState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    fetch("../edicao.json")
      .then((r) => {
        if (!r.ok) throw new Error("fetch failed");
        return r.json() as Promise<Edicao>;
      })
      .then((data) => {
        if (cancelled) return;
        const items = data.noticias.filter((n) => !n.em_apuracao);
        if (!items.length) {
          setState({ status: "empty" });
          return;
        }
        setState({ status: "ready", noticia: items[0] });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <aside className="landing-aside" aria-labelledby="landing-preview-title">
      <p id="landing-preview-title" className="landing-aside-label">
        Live from the gazette
      </p>
      <article className="landing-ticker" aria-live="polite">
        {state.status === "loading" && (
          <p className="landing-ticker-loading">Loading verified headline…</p>
        )}
        {state.status === "empty" && (
          <p className="landing-ticker-empty">
            No verified items in this edition yet.
          </p>
        )}
        {state.status === "error" && (
          <p className="landing-ticker-empty">
            Run <code>make boletim</code> to generate the edition.
          </p>
        )}
        {state.status === "ready" && (
          <>
            <span className="landing-ticker-meta">
              {state.noticia.municipio}, {state.noticia.uf} ·{" "}
              {formatDate(state.noticia.data)}
            </span>
            <h2 className="landing-ticker-title">
              {state.noticia.titulo_en || state.noticia.titulo}
            </h2>
            <p className="landing-ticker-lead">
              {state.noticia.resumo_en || state.noticia.lead}
            </p>
            {state.noticia.evidencia && (
              <blockquote className="landing-ticker-evidence" lang="pt-BR">
                {state.noticia.evidencia.slice(0, 180)}…
              </blockquote>
            )}
            <a
              className="landing-ticker-link"
              href={`../index.html?city=${state.noticia.municipio_id}`}
            >
              Open in edition →
            </a>
          </>
        )}
      </article>
      <p className="landing-aside-note">
        Source: Querido Diário / Open Knowledge Brasil (CC-BY)
      </p>
    </aside>
  );
}
