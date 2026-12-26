import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { recovery } from "../../../lib/database";

const password = z.string().min(1).max(200);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("code"), code: z.string().max(60) }),
  z.object({ action: z.literal("list"), password }),
  z.object({ action: z.literal("reset"), password, id: z.uuid() }),
  z.object({ action: z.literal("view"), password, id: z.uuid() }),
  z.object({ action: z.literal("delete"), password, id: z.uuid() }),
  z.object({
    action: z.literal("unpin"),
    password,
    id: z.uuid(),
    slot: z.int().min(1).max(50),
  }),
]);
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => json({ error }, status);
let minute = 0,
  tries = 0;
export async function POST(req: NextRequest) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Origem inválida.", 403);
  if (minute !== Math.floor(Date.now() / 60000)) {
    minute = Math.floor(Date.now() / 60000);
    tries = 0;
  }
  if (++tries > 30) return fail("Aguarde um minuto e tente de novo.", 429);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Confira os dados.");
  const body = parsed.data;
  try {
    if (body.action !== "code") {
      const owner = process.env.OWNER_PASSWORD;
      if (!owner || owner.length < 12)
        return fail("Área do dono não configurada.", 503);
      if (
        !timingSafeEqual(
          Buffer.from(hash(body.password)),
          Buffer.from(hash(owner)),
        )
      ) {
        await new Promise((done) => setTimeout(done, 1500));
        return fail("Senha incorreta.", 403);
      }
      if (body.action !== "reset") {
        const data = await recovery({
          action: body.action,
          ...("id" in body ? { id: body.id } : {}),
          ...("slot" in body ? { slot: body.slot } : {}),
        });
        if (data.ok === false) return fail("Não encontrado.", 404);
        return json(data);
      }
    }
    const organizer = randomBytes(32).toString("base64url");
    const result = await recovery(
      body.action === "code"
        ? {
            action: "recover",
            digest: hash(organizer),
            code: hash(body.code.toLowerCase().replace(/[^a-f0-9]/g, "")),
          }
        : { action: "reset", digest: hash(organizer), id: body.id },
    );
    if (!result.ok) return fail("Código ou premiação não encontrados.", 404);
    return json({ organizer, name: result.name });
  } catch {
    return fail("Não foi possível recuperar agora. Tente novamente.", 503);
  }
}
