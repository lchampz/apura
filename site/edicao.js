const TIPO_LABEL = {
  dispensa_licitacao: "Direct procurement",
  contratacao_emergencial: "Emergency contract",
  nomeacao: "Appointment",
  subsidio: "Subsidy",
  outros_relevantes: "Other relevant",
};

let edicao = null;
let noticiaAtiva = null;
let shareObserver = null;

async function carregar() {
  const resp = await fetch("edicao.json");
  edicao = await resp.json();
  popularFiltros();
  renderizar();
  document.getElementById("data-edicao").textContent = formatarData(edicao.edicao);
  document.getElementById("versao-pipeline").textContent = `Pipeline ${edicao.meta.versao_pipeline}`;
  initStickyShare();
}

function formatarData(iso) {
  const [y, m, d] = iso.split("-");
  const meses = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d} ${meses[parseInt(m, 10) - 1]} ${y}`;
}

function tituloNoticia(n) {
  return n.titulo_en || n.titulo;
}

function resumoNoticia(n) {
  return n.resumo_en || n.lead;
}

function podeCompartilhar(n) {
  return n.human_approved !== false && !n.em_apuracao && n.selo !== "em_apuracao";
}

function popularFiltros() {
  const select = document.getElementById("filtro-municipio");
  edicao.municipios.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = `${m.nome} — ${m.uf}`;
    select.appendChild(opt);
  });

  document.getElementById("filtro-municipio").addEventListener("change", renderizar);
  document.getElementById("filtro-tipo").addEventListener("change", renderizar);
}

function filtrar() {
  const mun = document.getElementById("filtro-municipio").value;
  const tipo = document.getElementById("filtro-tipo").value;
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
    <span>${n.municipio} — ${n.uf}</span>
    <span>${formatarData(n.data)}</span>
    <span>${TIPO_LABEL[n.tipo] || n.tipo}</span>
    ${seloConfianca(n)}
    ${badgeConfianca(n.confianca)}
    <span>Ed. ${n.edicao}</span>
  `;
}

function linkArtigo(n) {
  return `${window.location.origin}${window.location.pathname}#noticia-${n.id}`;
}

function textoWhatsapp(n) {
  const linhas = [
    `*APURA* — ${n.municipio}/${n.uf} · ${n.data}`,
    "",
    `*${tituloNoticia(n)}*`,
    resumoNoticia(n),
    "",
    n.evidencia ? `Evidence: _${n.evidencia.slice(0, 280)}_` : "",
    n.pdf_url && n.pdf_url !== "#" ? `Source: ${n.pdf_url}` : "",
    linkArtigo(n),
    "",
    "Verified excerpt from the official gazette · apura.ai",
  ];
  return linhas.filter(Boolean).join("\n").slice(0, 4096);
}

function urlWhatsapp(n) {
  return `https://wa.me/?text=${encodeURIComponent(textoWhatsapp(n))}`;
}

function mailtoCompartilhar(n) {
  const subject = encodeURIComponent(`APURA: ${tituloNoticia(n)}`);
  const body = encodeURIComponent(
    `${tituloNoticia(n)}\n\n${resumoNoticia(n)}\n\n${linkArtigo(n)}\n\nPDF: ${n.pdf_url}`
  );
  return `mailto:?subject=${subject}&body=${body}`;
}

function htmlShareBar(n, compact = false) {
  if (!podeCompartilhar(n)) return "";
  const cls = compact ? "share-btn share-btn-compact" : "share-btn";
  return `
    <a class="${cls} share-wa" href="${urlWhatsapp(n)}" target="_blank" rel="noopener" aria-label="Share on WhatsApp">WhatsApp</a>
    <button type="button" class="${cls} share-copy" data-link="${linkArtigo(n)}" aria-label="Copy link">Copy link</button>
    <a class="${cls} share-mail" href="${mailtoCompartilhar(n)}" aria-label="Share by email">Email</a>
  `;
}

function mostrarToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(mostrarToast._t);
  mostrarToast._t = setTimeout(() => { toast.hidden = true; }, 2200);
}

function bindShareActions(root) {
  root.querySelectorAll(".share-copy").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.link);
        mostrarToast("Link copied");
      } catch {
        mostrarToast("Could not copy");
      }
    });
  });
}

function ativarStickyShare(n) {
  noticiaAtiva = n;
  const sticky = document.getElementById("share-sticky");
  const actions = document.getElementById("share-sticky-actions");
  const label = document.getElementById("share-sticky-label");
  if (!sticky || !actions || !label) return;
  if (!n || !podeCompartilhar(n)) {
    sticky.hidden = true;
    return;
  }
  label.textContent = tituloNoticia(n).slice(0, 48);
  actions.innerHTML = htmlShareBar(n, true);
  bindShareActions(actions);
  sticky.hidden = window.innerWidth > 640;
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
        const id = visivel.target.dataset.noticiaId;
        const n = edicao.noticias.find((x) => x.id === id);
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

  document.getElementById("contagem-noticias").textContent =
    `${noticias.length} stor${noticias.length !== 1 ? "ies" : "y"}`;

  const destaqueEl = document.getElementById("destaque");
  if (noticias.length) {
    const d = noticias[0];
    destaqueEl.hidden = false;
    destaqueEl.dataset.noticiaId = d.id;
    document.getElementById("destaque-titulo").textContent = tituloNoticia(d);
    document.getElementById("destaque-lead").textContent = resumoNoticia(d);
    document.getElementById("destaque-meta").innerHTML = metaCard(d);
    const shareDest = document.getElementById("destaque-share");
    shareDest.innerHTML = htmlShareBar(d);
    bindShareActions(shareDest);
    ativarStickyShare(d);
  } else {
    destaqueEl.hidden = true;
    const sticky = document.getElementById("share-sticky");
    if (sticky) sticky.hidden = true;
  }

  const feed = document.getElementById("feed");
  feed.innerHTML = "";
  noticias.slice(destaqueEl.hidden ? 0 : 1).forEach((n, i) => {
    const art = document.createElement("article");
    art.className = "card";
    art.id = `noticia-${n.id}`;
    art.dataset.noticiaId = n.id;
    art.style.animationDelay = `${(i + 1) * 80}ms`;
    art.innerHTML = `
      <h3><a href="${n.pdf_url}" target="_blank" rel="noopener">${tituloNoticia(n)}</a></h3>
      <p>${resumoNoticia(n)}</p>
      <div class="card-meta">${metaCard(n)}</div>
      <div class="share-bar inline-share">${htmlShareBar(n)}</div>
    `;
    feed.appendChild(art);
    bindShareActions(art);
  });

  initStickyShare();

  const fontes = document.getElementById("fontes-lista");
  fontes.innerHTML = "";
  noticias.forEach((n, i) => {
    const div = document.createElement("div");
    div.className = "fonte-item";
    div.style.animationDelay = `${i * 60}ms`;
    div.innerHTML = `
      <strong>${n.municipio}</strong> — ${tituloNoticia(n)}
      <blockquote>${n.evidencia}</blockquote>
      <a href="${n.pdf_url}" target="_blank" rel="noopener">Original PDF →</a>
    `;
    fontes.appendChild(div);
  });

  const listaAp = document.getElementById("apuracao-lista");
  listaAp.innerHTML = apuracao.length
    ? apuracao.map((n) => `<li><strong>${n.municipio}</strong>: ${tituloNoticia(n)}</li>`).join("")
    : "<li>No pending findings in this edition.</li>";
}

if (document.getElementById("filtro-municipio")) {
  carregar().catch(console.error);
}
