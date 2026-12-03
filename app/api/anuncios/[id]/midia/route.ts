import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { midiaAnuncio, previaAnuncio, type Midia } from "@/lib/meta";

// GET /api/anuncios/:id/midia — vídeo ou arte do criativo; se não der, o iframe de prévia do Meta.
export async function GET(_req: Request, ctx: RouteContext<"/api/anuncios/[id]/midia">) {
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  const user = s.user as typeof s.user & { role?: string; anunciante?: string | null };
  const { id } = await ctx.params;

  const ad = await prisma.metaAnuncio.findUnique({ where: { id } });
  if (!ad) return NextResponse.json({ erro: "Anúncio não encontrado." }, { status: 404 });
  const conta = await prisma.metaConta.findUnique({ where: { id: ad.contaId } });
  if (user.role !== "admin" && conta && conta.anunciante !== user.anunciante) {
    return NextResponse.json({ erro: "Este anúncio é de outro anunciante." }, { status: 403 });
  }

  let midia: Midia | null = null, previa: string | null = null, erro: string | null = null;
  try { midia = await midiaAnuncio(id); } catch { /* tenta a prévia */ }
  if (!midia || midia.tipo === "video") {
    // vídeo: a prévia é a alternativa se o mp4 falhar no navegador
    try { previa = await previaAnuncio(id, "MOBILE_FEED_STANDARD"); } catch (e) { erro = (e as Error).message; }
  }
  return NextResponse.json({ midia, previa, erro: midia || previa ? null : erro });
}
