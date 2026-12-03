"use client";

import { useEffect, useMemo, useState } from "react";
import type { Criativo } from "@/lib/anuncios";
import { ADV, ADV_KEYS, fmt, money, type AdvKey } from "@/lib/constantes";
import type { Midia } from "@/lib/meta";
import { Seg } from "./Seg";

type Metrica = "vendas" | "fat" | "leads" | "cpl";
type Dados = { k: string; midia: Midia | null; previa: string | null; erro: string | null };

const METRICAS: [Metrica, string][] = [["vendas", "Mais vendas"], ["fat", "Mais faturamento"], ["leads", "Mais leads"], ["cpl", "Menor custo por lead"]];
const MIN_LEADS_CPL = 5; // evita "campeão" de custo por lead com 1 lead só

const cplDe = (c: Criativo) => (c.n.gasto > 0 && c.n.leads > 0 ? c.n.gasto / c.n.leads : null);
const ordenar: Record<Metrica, (a: Criativo, b: Criativo) => number> = {
  vendas: (a, b) => b.n.vendas - a.n.vendas || b.n.fat - a.n.fat || b.n.leads - a.n.leads,
  fat: (a, b) => b.n.fat - a.n.fat || b.n.vendas - a.n.vendas || b.n.leads - a.n.leads,
  leads: (a, b) => b.n.leads - a.n.leads || b.n.vendas - a.n.vendas,
  cpl: (a, b) => cplDe(a)! - cplDe(b)! || b.n.leads - a.n.leads,
};
const valido: Record<Metrica, (c: Criativo) => boolean> = {
  vendas: (c) => c.n.vendas > 0, fat: (c) => c.n.fat > 0, leads: (c) => c.n.leads > 0,
  cpl: (c) => cplDe(c) !== null && c.n.leads >= MIN_LEADS_CPL,
};
const destaque = (m: Metrica, c: Criativo) =>
  m === "vendas" ? `${fmt(c.n.vendas)} ${c.n.vendas === 1 ? "venda" : "vendas"}`
  : m === "fat" ? money(c.n.fat)
  : m === "leads" ? `${fmt(c.n.leads)} leads`
  : `${money(cplDe(c)!)} / lead`;

export default function CriativosCampeoes({ criativos, rotulo, isAdmin }: { criativos: Criativo[]; rotulo: string; isAdmin: boolean }) {
  const [metrica, setMetrica] = useState<Metrica>("vendas");
  const [adv, setAdv] = useState<"todos" | AdvKey>("todos");
  const [escolhido, setEscolhido] = useState<string | null>(null);

  const ranking = useMemo(
    () => criativos.filter((c) => (adv === "todos" || c.anunciante === adv) && valido[metrica](c)).sort(ordenar[metrica]).slice(0, 6),
    [criativos, adv, metrica],
  );
  const atual = ranking.find((c) => c.id === escolhido) ?? ranking[0] ?? null;
  const advs = ADV_KEYS.filter((k) => criativos.some((c) => c.anunciante === k));

  return (
    <section className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 12 }}>
        <div style={{ marginRight: "auto" }}>
          <h2 className="h2">Criativos campeões</h2>
          <p className="muted" style={{ marginTop: 4 }}>
            O vídeo ou a arte que mais está dando resultado · {rotulo}. Conta só leads com ID do anúncio (vendas estimadas pelo número de WhatsApp ficam fora).
          </p>
        </div>
        {isAdmin && advs.length > 1 && (
          <Seg<"todos" | AdvKey> label="Anunciante" value={adv} onChange={(v) => { setAdv(v); setEscolhido(null); }}
            options={[["todos", "Todos"], ...advs.map((k) => [k, ADV[k].nome] as ["todos" | AdvKey, string])]}
            dots={Object.fromEntries(advs.map((k) => [k, ADV[k].cor]))} />
        )}
        <Seg<Metrica> label="Ordenar por" options={METRICAS} value={metrica} onChange={(v) => { setMetrica(v); setEscolhido(null); }} />
      </div>

      {!atual ? (
        <p className="muted" style={{ padding: "24px 0" }}>
          {criativos.length === 0
            ? "Nenhum anúncio das contas do Meta conectadas trouxe resultado neste período."
            : metrica === "cpl" ? `Nenhum criativo com investimento e pelo menos ${MIN_LEADS_CPL} leads neste período.`
            : "Nenhum criativo com esse resultado neste período."}
        </p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
          <div style={{ flex: "1 1 360px", maxWidth: 460, minWidth: 0, display: "flex", flexDirection: "column", gap: 10 }}>
            <Player key={atual.id} c={atual} />
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="pill" style={{ background: "#FFF4D6", color: "#7A5A00", cursor: "default" }}>
                {ranking[0].id === atual.id ? "🏆 1º lugar" : `${ranking.indexOf(atual) + 1}º lugar`}
              </span>
              <span style={{ fontWeight: 600 }}>{destaque(metrica, atual)}</span>
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{atual.nome}</div>
              <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                <span className="dot" style={{ background: ADV[atual.anunciante].cor }} />{ADV[atual.anunciante].nome} · {atual.campanha}
              </div>
              {atual.titulo && <p className="muted" style={{ marginTop: 6 }}>{atual.titulo}</p>}
            </div>
            <Numeros c={atual} />
          </div>

          <ol style={{ flex: "1 1 340px", minWidth: 0, listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            {ranking.map((c, i) => {
              const on = c.id === atual.id;
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => setEscolhido(c.id)} aria-pressed={on}
                    style={{
                      width: "100%", display: "flex", alignItems: "center", gap: 12, padding: 8, borderRadius: 12, cursor: "pointer", textAlign: "left",
                      border: `1px solid ${on ? "#1F4E99" : "#E3E8EF"}`, background: on ? "#F1F5FC" : "#fff", font: "inherit", color: "inherit",
                    }}>
                    <span style={{ width: 22, textAlign: "center", fontWeight: 700, color: i === 0 ? "#B07A00" : "#5B6576" }}>{i + 1}</span>
                    <Miniatura c={c} />
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <span style={{ display: "block", fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.nome}</span>
                      <span className="muted" style={{ display: "block", fontSize: 12 }}>
                        <span className="dot" style={{ background: ADV[c.anunciante].cor }} />
                        {fmt(c.n.leads)} leads · {fmt(c.n.vendas)} vendas · {money(c.n.fat)}
                      </span>
                    </span>
                    <span style={{ fontWeight: 700, fontSize: 13, whiteSpace: "nowrap" }}>{destaque(metrica, c)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}

function Miniatura({ c }: { c: Criativo }) {
  return (
    <span style={{ position: "relative", width: 56, height: 56, flex: "0 0 56px", borderRadius: 8, overflow: "hidden", background: "#EEF0F3", display: "block" }}>
      {c.thumb && <img src={c.thumb} alt="" referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
      <span style={{ position: "absolute", right: 3, bottom: 3, fontSize: 10, fontWeight: 700, background: "rgba(23,32,51,.75)", color: "#fff", borderRadius: 4, padding: "1px 4px" }}>
        {c.video ? "▶ vídeo" : "arte"}
      </span>
    </span>
  );
}

function Numeros({ c }: { c: Criativo }) {
  const cpl = cplDe(c);
  const itens: [string, string][] = [
    ["Leads", fmt(c.n.leads)], ["Cotações", fmt(c.n.cot)], ["Vendas", fmt(c.n.vendas)], ["Faturamento", money(c.n.fat)],
    ["Investido", c.n.gasto ? money(c.n.gasto) : "—"], ["Custo/lead", cpl ? money(cpl) : "—"],
    ["Conversão", c.n.leads ? Math.round((c.n.vendas / c.n.leads) * 1000) / 10 + "%" : "—"],
    ["ROAS", c.n.gasto ? (c.n.fat / c.n.gasto).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "x" : "—"],
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6 }}>
      {itens.map(([l, v]) => (
        <div key={l} style={{ background: "#F4F6FA", borderRadius: 10, padding: "6px 8px" }}>
          <div style={{ fontSize: 11, color: "#5B6576" }}>{l}</div>
          <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: "nowrap" }}>{v}</div>
        </div>
      ))}
    </div>
  );
}

/** Toca o vídeo (ou mostra a arte) do criativo; se não der, usa a prévia que o Meta gera. */
function Player({ c }: { c: Criativo }) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [videoFalhou, setVideoFalhou] = useState(false);
  useEffect(() => {
    let vivo = true;
    fetch(`/api/anuncios/${c.id}/midia`)
      .then((r) => r.json())
      .then((j) => vivo && setDados({ k: c.id, midia: j.midia ?? null, previa: j.previa ?? null, erro: j.erro ?? null }))
      .catch(() => vivo && setDados({ k: c.id, midia: null, previa: null, erro: "Falha ao carregar." }));
    return () => { vivo = false; };
  }, [c.id]);

  const caixa: React.CSSProperties = { background: "#0F1626", borderRadius: 12, overflow: "hidden", aspectRatio: "4 / 5", display: "flex", alignItems: "center", justifyContent: "center" };
  const m = dados?.midia;
  if (!dados) {
    return <div style={caixa}>{c.thumb ? <img src={c.thumb} alt="" referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "contain", opacity: 0.5 }} /> : <span style={{ color: "#fff" }}>Carregando…</span>}</div>;
  }
  if (m?.tipo === "video" && !videoFalhou) {
    return (
      <div style={caixa}>
        <video src={m.src} poster={m.poster ?? c.thumb ?? undefined} controls autoPlay muted loop playsInline onError={() => setVideoFalhou(true)}
          style={{ width: "100%", height: "100%", objectFit: "contain", background: "#000" }} />
      </div>
    );
  }
  if (m?.tipo === "imagem") {
    return <div style={caixa}><img src={m.src} alt={c.nome} referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "contain" }} /></div>;
  }
  if (dados.previa) {
    return (
      <div style={{ ...caixa, background: "#F4F6FA", aspectRatio: "auto" }}>
        <iframe title={`Prévia de ${c.nome}`} src={dados.previa} style={{ width: "100%", height: 600, border: 0 }} sandbox="allow-scripts allow-same-origin allow-popups" referrerPolicy="no-referrer" />
      </div>
    );
  }
  return (
    <div style={{ ...caixa, flexDirection: "column", gap: 8, padding: 16 }}>
      {c.thumb && <img src={c.thumb} alt={c.nome} referrerPolicy="no-referrer" style={{ maxWidth: "100%", maxHeight: "80%", objectFit: "contain" }} />}
      <span style={{ color: "#C9D1DE", fontSize: 12, textAlign: "center" }}>{dados.erro ?? "Não foi possível carregar o criativo."}</span>
    </div>
  );
}
