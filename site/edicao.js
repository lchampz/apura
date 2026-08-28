const TIPO_LABEL = {
  dispensa_licitacao: "Direct procurement",
  contratacao_emergencial: "Emergency contract",
  nomeacao: "Appointment",
  subsidio: "Subsidy",
  outros_relevantes: "Other relevant",
};

const TIPO_EN = {
  dispensa_licitacao: "Direct procurement published in gazette",
  contratacao_emergencial: "Emergency contracting in official gazette",
  nomeacao: "Personnel appointment published",
  subsidio: "Subsidy or grant published",
  decreto_emergencia: "Emergency decree published",
  outros_relevantes: "Relevant act in official gazette",
};

let edicao = null;
let noticiaAtiva = null;
let shareObserver = null;

function aplicarDeepLink() {
  const city = new URLSearchParams(window.location.search).get("city");
  const select = document.getElementById("filtro-municipio");
  if (!city || !select) return false;
  const ok = [...select.options].some((o) => o.value === city);
  if (ok) select.value = city;
  return ok;
}

function sincronizarUrlCidade() {
  const select = document.getElementById("filtro-municipio");
  if (!select) return;
  const url = new URL(window.location.href);
  if (select.value) url.searchParams.set("city", select.value);
  else url.searchParams.delete("city");
  window.history.replaceState({}, "", url);
}

async function carregar() {
  const skeleton = document.getElementById("loading-skeleton");
  try {
    const resp = await fetch("edicao.json");
    edicao = await resp.json();
    if (skeleton) skeleton.hidden = true;
    popularFiltros();
    const deepLinked = aplicarDeepLink();
    renderizar();
    if (deepLinked) {
      document.querySelector(".filtros")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    configurarCompartilhamentoEdicao();
    document.getElementById("data-edicao").textContent = formatarData(edicao.edicao);
    document.getElementById("versao-pipeline").textContent = `Pipeline ${edicao.meta.versao_pipeline}`;
    initStickyShare();
  } catch (err) {
    if (skeleton) {
      skeleton.innerHTML = '<p class="loading-error">Could not load edition — run <code>make boletim</code>.</p>';
    }
    console.error(err);
  }
}

function formatarData(iso) {
  const [y, m, d] = iso.split("-");
  const meses = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${meses[parseInt(m, 10) - 1]} ${d}, ${y}`;
}

function tituloNoticia(n) {
  return n.titulo_en || TIPO_EN[n.tipo] || n.titulo;
}

function resumoNoticia(n) {
  return n.resumo_en || n.lead;
}

function podeCompartilhar(n) {
  return n.human_approved !== false && !n.em_apuracao && n.selo !== "em_apuracao";
}

function popularFiltros() {
  const select = document.getElementById("filtro-municipio");
  if (!select) return;
  edicao.municipios.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = `${m.nome} — ${m.uf}`;
    select.appendChild(opt);
  });

  select.addEventListener("change", () => {
    sincronizarUrlCidade();
    transicionarRender();
  });
  document.getElementById("filtro-tipo").addEventListener("change", transicionarRender);
}

function transicionarRender() {
  const feed = document.getElementById("feed");
  const destaque = document.getElementById("destaque");
  [feed, destaque].forEach((el) => el?.classList.add("is-filtering"));
  window.requestAnimationFrame(() => {
    renderizar();
    window.requestAnimationFrame(() => {
      [feed, destaque].forEach((el) => el?.classList.remove("is-filtering"));
    });
  });
}

function filtrar() {
  const mun = document.getElementById("filtro-municipio")?.value ?? "";
  const tipo = document.getElementById("filtro-tipo")?.value ?? "";
  return edicao.noticias.filter((n) => {
    if (mun && n.municipio_id !== mun) return false;
    if (tipo && n.tipo !== tipo) return false;
    return true;
  });
}

function badgeConfianca(nivel) {
  const cls = { alta: "badge-alta", media: "badge-media", baixa: "badge-baixa" }[nivel] || "badge-baixa";
  return `<span class="badge ${cls}">${nivel}</span>`;
}

function seloConfianca(n) {
  const emApuracao = n.em_apuracao || n.selo === "em_apuracao";
  const cls = emApuracao ? "selo-em-apuracao" : "selo-verificado";
  const label = emApuracao ? "Under review" : "Verified";
  let html = `<span class="selo ${cls}">${label}</span>`;
  if (n.similaridade_score != null) {
    html += ` <span class="similaridade-score" title="Claim vs evidence similarity">sim ${(n.similaridade_score * 100).toFixed(0)}%</span>`;
  }
  return html;
}

function metaCard(n) {
  return `
    <span>${n.municipio}, ${n.uf}</span>
    <span>${formatarData(n.data)}</span>
    <span>${TIPO_LABEL[n.tipo] || n.tipo}</span>
    ${seloConfianca(n)}
    ${badgeConfianca(n.confianca)}
    <span>Ed. ${n.edicao}</span>
  `;
}

function textoWhatsapp(n) {
  const linhas = [
    `APURA — ${n.municipio}, ${n.uf} · ${formatarData(n.data)}`,
    tituloNoticia(n),
    resumoNoticia(n),
    n.pdf_url && n.pdf_url !== "#" ? `View source PDF: ${n.pdf_url}` : "",
    "Verified excerpt from the official gazette · apura.ai",
  ];
  return linhas.filter(Boolean).join("\n").slice(0, 4096);
}

function montarDigest(noticias) {
  const compartilhaveis = noticias.filter(podeCompartilhar);
  const mun = document.getElementById("filtro-municipio");
  const munLabel = mun?.selectedOptions?.[0]?.textContent || "All municipalities";
  const headlines = compartilhaveis.slice(0, 5).map((n) => `${tituloNoticia(n)} (${n.municipio}, ${n.uf})`).join("\n");
  const editionUrl = window.location.href.split("#")[0];
  return `APURA — ${munLabel}, ${formatarData(edicao.edicao)}\n${headlines}\nRead verified excerpts: ${editionUrl}`;
}

function abrirWhatsApp(texto) {
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
}

function shareCardHtml(n, { compact = false } = {}) {
  const shareable = podeCompartilhar(n);
  const cls = compact ? "share-card share-card--compact" : "share-card";

  return `
    <aside class="${cls}" aria-label="Share preview for ${tituloNoticia(n)}">
      <div class="share-card-body">
        <h4 class="share-card-title">${tituloNoticia(n)}</h4>
        <p class="share-card-municipio">${n.municipio}, ${n.uf}</p>
        <div class="share-card-badges">${badgeConfianca(n.confianca)}</div>
        <a class="share-card-pdf" href="${n.pdf_url}" target="_blank" rel="noopener"${shareable ? "" : ' aria-disabled="true"'}>
          View source PDF →
        </a>
      </div>
      <button
        type="button"
        class="btn-whatsapp btn-whatsapp--card"
        aria-label="Share on WhatsApp"
        data-noticia-id="${n.id}"
        ${shareable ? "" : "disabled"}
      >
        <svg class="btn-whatsapp-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
      </button>
    </aside>
  `;
}

function configurarCompartilhamentoEdicao() {
  const bar = document.getElementById("share-bar");
  const btn = document.getElementById("btn-share-whatsapp");
  if (!bar || !btn) return;

  bar.hidden = false;
  btn.addEventListener("click", () => {
    const noticias = filtrar().filter((n) => !n.em_apuracao);
    if (!noticias.some(podeCompartilhar)) return;
    abrirWhatsApp(montarDigest(noticias));
  });

  document.addEventListener("click", (e) => {
    const cardBtn = e.target.closest(".btn-whatsapp--card");
    if (!cardBtn || cardBtn.disabled) return;
    const n = edicao.noticias.find((item) => item.id === cardBtn.dataset.noticiaId);
    if (n) abrirWhatsApp(textoWhatsapp(n));
  });
}

function atualizarBarraCompartilhamento(noticias) {
  const btn = document.getElementById("btn-share-whatsapp");
  const hint = document.getElementById("share-bar-hint");
  if (!btn) return;
  const temCompartilhaveis = noticias.some(podeCompartilhar);
  btn.disabled = !temCompartilhaveis;
  if (hint) hint.hidden = temCompartilhaveis;
}

function ativarStickyShare(n) {
  noticiaAtiva = n;
  const sticky = document.getElementById("share-sticky");
  const context = document.getElementById("share-sticky-context");
  const btn = document.getElementById("btn-sticky-whatsapp");
  if (!sticky || !btn) return;

  const compartilhaveis = filtrar().filter(podeCompartilhar);
  if (!compartilhaveis.length || window.innerWidth > 640) {
    sticky.hidden = true;
    return;
  }

  const alvo = n && podeCompartilhar(n) ? n : compartilhaveis[0];
  if (context) {
    context.textContent = `${alvo.municipio}, ${alvo.uf} · ${tituloNoticia(alvo).slice(0, 52)}`;
    context.hidden = false;
  }
  btn.onclick = () => abrirWhatsApp(textoWhatsapp(alvo));
  sticky.hidden = false;
}

function initStickyShare() {
  window.addEventListener("resize", () => {
    if (noticiaAtiva) ativarStickyShare(noticiaAtiva);
  });

  if (shareObserver) shareObserver.disconnect();
  shareObserver = new IntersectionObserver(
    (entries) => {
      const visivel = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visivel) {
        const n = edicao.noticias.find((x) => x.id === visivel.target.dataset.noticiaId);
        if (n) ativarStickyShare(n);
      }
    },
    { threshold: [0.25, 0.5, 0.75], rootMargin: "-80px 0px -80px 0px" }
  );

  document.querySelectorAll("[data-noticia-id]").forEach((el) => shareObserver.observe(el));
}

function renderizar() {
  const noticias = filtrar().filter((n) => !n.em_apuracao);
  const apuracao = filtrar().filter((n) => n.em_apuracao);

  const contagem = document.getElementById("contagem-noticias");
  if (contagem) {
    contagem.textContent = `${noticias.length} item${noticias.length !== 1 ? "s" : ""}`;
  }

  atualizarBarraCompartilhamento(filtrar());

  const destaqueEl = document.getElementById("destaque");
  if (destaqueEl) {
    if (noticias.length) {
      const d = noticias[0];
      destaqueEl.hidden = false;
      destaqueEl.dataset.noticiaId = d.id;
      document.getElementById("destaque-titulo").textContent = tituloNoticia(d);
      document.getElementById("destaque-lead").textContent = resumoNoticia(d);
      document.getElementById("destaque-meta").innerHTML = metaCard(d);
      const shareDest = document.getElementById("destaque-share");
      if (shareDest) shareDest.innerHTML = shareCardHtml(d);
      ativarStickyShare(d);
    } else {
      destaqueEl.hidden = true;
      const sticky = document.getElementById("share-sticky");
      if (sticky) sticky.hidden = true;
    }
  }

  const feed = document.getElementById("feed");
  if (feed) {
    feed.replaceChildren();
    noticias.slice(destaqueEl?.hidden ? 0 : 1).forEach((n, i) => {
      const art = document.createElement("article");
      art.className = "card";
      art.id = `noticia-${n.id}`;
      art.dataset.noticiaId = n.id;
      art.style.animationDelay = `${(i + 1) * 80}ms`;
      art.innerHTML = `
        <h3><a href="${n.pdf_url}" target="_blank" rel="noopener">${tituloNoticia(n)}</a></h3>
        <p class="card-resumo-en">${resumoNoticia(n)}</p>
        <blockquote class="card-evidencia-pt" lang="pt-BR">${n.evidencia || n.lead}</blockquote>
        <div class="card-meta">${metaCard(n)}</div>
        ${shareCardHtml(n, { compact: true })}
      `;
      feed.appendChild(art);
    });
    initStickyShare();
  }

  const fontes = document.getElementById("fontes-lista");
  if (fontes) {
    fontes.innerHTML = "";
    noticias.forEach((n, i) => {
      const div = document.createElement("div");
      div.className = "fonte-item";
      div.style.animationDelay = `${i * 60}ms`;
      div.innerHTML = `
        <strong>${n.municipio}</strong> — ${tituloNoticia(n)}
        <blockquote lang="pt-BR">${n.evidencia}</blockquote>
        <a href="${n.pdf_url}" target="_blank" rel="noopener">View source PDF →</a>
      `;
      fontes.appendChild(div);
    });
  }

  const listaAp = document.getElementById("apuracao-lista");
  if (listaAp) {
    listaAp.innerHTML = apuracao.length
      ? apuracao.map((n) => `<li><strong>${n.municipio}</strong>: ${tituloNoticia(n)}</li>`).join("")
      : "<li>No pending findings in this edition.</li>";
  }
}

function iniciarEmbed() {
  fetch("edicao.json")
    .then((r) => r.json())
    .then((data) => {
      edicao = data;
      const select = document.getElementById("embed-filtro-municipio");
      const feed = document.getElementById("embed-feed");
      if (!select || !feed) return;

      edicao.municipios.forEach((m) => {
        const opt = document.createElement("option");
        opt.value = m.id;
        opt.textContent = `${m.nome}, ${m.uf}`;
        select.appendChild(opt);
      });

      function renderEmbed() {
        const mun = select.value;
        const items = edicao.noticias
          .filter((n) => !n.em_apuracao)
          .filter((n) => !mun || n.municipio_id === mun)
          .slice(0, 3);

        if (!items.length) {
          feed.innerHTML = '<p class="embed-empty">No verified items for this filter.</p>';
          return;
        }

        feed.innerHTML = items
          .map(
            (n) => `
          <article class="embed-card">
            <h3 class="embed-card-title">${tituloNoticia(n)}</h3>
            <p class="embed-card-mun">${n.municipio}, ${n.uf}</p>
            ${badgeConfianca(n.confianca)}
            <a class="embed-card-link" href="${n.pdf_url}" target="_blank" rel="noopener">View source PDF</a>
          </article>
        `
          )
          .join("");
      }

      select.addEventListener("change", renderEmbed);
      renderEmbed();
    })
    .catch(console.error);
}

if (document.getElementById("filtro-municipio")) {
  carregar().catch(console.error);
}
