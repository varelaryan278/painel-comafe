// Mostrado na hora em que se troca de página (o cabeçalho continua): evita a tela "parada" enquanto os dados carregam.
export default function Loading() {
  const bloco = (h: number) => <div className="esqueleto" style={{ height: h }} />;
  return (
    <main className="container" aria-busy="true" aria-label="Carregando" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span className="rodinha" style={{ color: "#1F4E99" }} aria-hidden="true" />
        <span className="muted">Carregando…</span>
      </div>
      {bloco(44)}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>{bloco(96)}{bloco(96)}{bloco(96)}{bloco(96)}</div>
      {bloco(320)}
    </main>
  );
}
