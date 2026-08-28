const TIPO_LABEL = {
  dispensa_licitacao: "Dispensa de licitação",
  contratacao_emergencial: "Contratação emergencial",
  nomeacao: "Nomeação",
  subsidio: "Subsídio",
  outros_relevantes: "Outros relevantes",
};

let edicao = null;

async function carregar() {
  const resp = await fetch("edicao.json");
  edicao = await resp.json();
  popularFiltros();
  renderizar();
  document.getElementById("data-edicao").textContent = formatarData(edicao.edicao);
  document.getElementById("versao-pipeline").textContent = `Pipeline ${edicao.meta.versao_pipeline}`;
}

function formatarData(iso) {
  const [y, m, d] = iso.split("-");
  const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  return `${d} ${meses[parseInt(m, 10) - 1]} ${y}`;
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
  const label = emApuracao ? "Em apuração" : "Verificado";
  let html = `<span class="selo ${cls}">${label}</span>`;
  if (n.similaridade_score != null) {
    html += ` <span class="similaridade-score" title="Similaridade claim vs evidência">sim ${(n.similaridade_score * 100).toFixed(0)}%</span>`;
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

function renderizar() {
  const noticias = filtrar().filter((n) => !n.em_apuracao);
  const apuracao = filtrar().filter((n) => n.em_apuracao);

  document.getElementById("contagem-noticias").textContent =
    `${noticias.length} notícia${noticias.length !== 1 ? "s" : ""}`;

  const destaqueEl = document.getElementById("destaque");
  if (noticias.length) {
    const d = noticias[0];
    destaqueEl.hidden = false;
    document.getElementById("destaque-titulo").textContent = d.titulo;
    document.getElementById("destaque-lead").textContent = d.lead;
    document.getElementById("destaque-meta").innerHTML = metaCard(d);
  } else {
    destaqueEl.hidden = true;
  }

  const feed = document.getElementById("feed");
  feed.innerHTML = "";
  noticias.slice(destaqueEl.hidden ? 0 : 1).forEach((n, i) => {
    const art = document.createElement("article");
    art.className = "card";
    art.style.animationDelay = `${(i + 1) * 80}ms`;
    art.innerHTML = `
      <h3><a href="${n.pdf_url}" target="_blank" rel="noopener">${n.titulo}</a></h3>
      <p>${n.lead}</p>
      <div class="card-meta">${metaCard(n)}</div>
    `;
    feed.appendChild(art);
  });

  const fontes = document.getElementById("fontes-lista");
  fontes.innerHTML = "";
  noticias.forEach((n, i) => {
    const div = document.createElement("div");
    div.className = "fonte-item";
    div.style.animationDelay = `${i * 60}ms`;
    div.innerHTML = `
      <strong>${n.municipio}</strong> — ${n.titulo}
      <blockquote>${n.evidencia}</blockquote>
      <a href="${n.pdf_url}" target="_blank" rel="noopener">PDF original →</a>
    `;
    fontes.appendChild(div);
  });

  const listaAp = document.getElementById("apuracao-lista");
  listaAp.innerHTML = apuracao.length
    ? apuracao.map((n) => `<li><strong>${n.municipio}</strong>: ${n.titulo}</li>`).join("")
    : "<li>Nenhum achado pendente nesta edição.</li>";
}

carregar().catch(console.error);
