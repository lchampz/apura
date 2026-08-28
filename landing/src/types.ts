export interface Noticia {
  id: string;
  municipio_id: string;
  municipio: string;
  uf: string;
  data: string;
  titulo: string;
  titulo_en?: string;
  lead: string;
  resumo_en?: string;
  evidencia?: string;
  em_apuracao?: boolean;
}

export interface Edicao {
  edicao: string;
  noticias: Noticia[];
}

export type TickerState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; noticia: Noticia }
  | { status: "empty" }
  | { status: "error" };
