import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash, createHmac } from "node:crypto";
import { z } from "zod";
import { perform, recovery } from "../../../lib/database";
import { modes } from "../../../lib/catalog";
import { validate } from "../../../lib/event";

const label = z.string().trim().min(1).max(150);
const session = z.string().regex(/^[a-f0-9]{24}$/);
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    name: label.max(80),
    deadline: z.iso.datetime({ local: true, precision: -1 }),
    mode: z.int().min(0).max(4),
    names: z.array(label.max(80)).min(2).max(50),
    selected: z
      .array(z.object({ title: label, question: label, description: label }))
      .min(1)
      .max(100),
  }),
  z.object({
    action: z.literal("join"),
    token: z.string().regex(/^[\w-]{43}$/),
  }),
  z.object({
    action: z.literal("claim"),
    session,
    slot: z.int().min(1).max(50),
    pin: z.string().regex(/^\d{6}$/),
  }),
  z.object({
    action: z.literal("save"),
    session,
    answers: z
      .array(
        z.object({
          category: z.uuid(),
          candidate: z.int().min(1).max(50).nullable(),
        }),
      )
      .max(100),
  }),
  z.object({ action: z.literal("read"), session }),
  z.object({ action: z.literal("close"), session }),
  z.object({ action: z.literal("delete"), session }),
  z.object({
    action: z.literal("vote"),
    session,
    category: z.uuid(),
    candidate: z.int().min(1).max(50).nullable(),
  }),
]);
const generate = () => randomBytes(32).toString("base64url");
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => json({ error }, status);
let minute = 0,
  creates = 0,
  requests = 0;
export async function POST(req: NextRequest) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Origem inválida.", 403);
  if (Number(req.headers.get("content-length")) > 250000)
    return fail("Dados muito grandes.");
  if (minute !== Math.floor(Date.now() / 60000)) {
    minute = Math.floor(Date.now() / 60000);
    creates = requests = 0;
  }
  if (++requests > 3000) return fail("Tente novamente em um minuto.", 429);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return fail(
      "Confira os dados. Use até 100 categorias e nomes de até 80 caracteres.",
    );
  const body = parsed.data;
  try {
    if (body.action === "create") {
      if (++creates > 20)
        return fail("Aguarde um minuto para criar outra premiação.", 429);
      const { names, name, deadline, mode, selected } = body;
      const problem = validate(names, deadline, selected.length);
      if (problem) return fail(problem);
      if (new Set(selected.map((c) => c.title)).size !== selected.length)
        return fail("Use títulos diferentes.");
      const organizer = generate(),
        group = generate();
      const result = await perform({
        action: "create",
        name,
        mode: modes[mode],
        deadline: deadline + "-03:00",
        selected,
        digest: hash(organizer),
        groupHash: hash(group),
        people: names.map((name) => ({ name, digest: hash(generate()) })),
      });
      if (!result.created) throw Error("Creation failed");
      // Se o código falhar, a premiação continua criada normalmente.
      let code: string | undefined = randomBytes(10).toString("hex");
      try {
        const saved = await recovery({
          action: "set",
          digest: hash(organizer),
          code: hash(code),
        });
        if (!saved.ok) code = undefined;
      } catch {
        code = undefined;
      }
      return json({ organizer, group, code });
    }
    const token =
      body.action === "join"
        ? body.token
        : req.cookies.get("award_" + body.session)?.value;
    if (!token) return fail("Abra novamente o link da premiação.", 401);
    const digest = hash(token);
    // Derive a per-room, per-person credential. Never send the PIN to PostgreSQL.
    const member =
      body.action === "claim"
        ? createHmac("sha256", process.env.AWARDS_SERVER_KEY || token)
            .update(JSON.stringify(["member", token, body.slot, body.pin]))
            .digest("base64url")
        : undefined;
    const result = await perform({
      action: body.action,
      ...(body.action === "claim" && member
        ? { access: hash(member), slot: body.slot }
        : {}),
      ...(body.action === "save" ? { answers: body.answers } : {}),
      digest,
      ...(body.action === "vote"
        ? { category: body.category, candidate: body.candidate }
        : {}),
    });
    if (result.error) return fail(result.error, result.status);
    const cookieToken = member && !result.event?.closed ? member : token;
    const sid = hash(cookieToken).slice(0, 24);
    let progress;
    if (result.event && result.event.slot === null && !result.event.closed) {
      try {
        const found = await recovery({ action: "progress", digest });
        if (found.ok) progress = found;
      } catch {
        // O painel continua funcionando sem o contador.
      }
    }
    const response = json({ ...result, progress, session: sid });
    if (body.action === "join" || body.action === "claim")
      response.cookies.set("award_" + sid, cookieToken, {
        httpOnly: true,
        path: "/api/evento",
        sameSite: "strict",
        secure:
          req.headers.get("x-forwarded-proto") === "https" ||
          req.nextUrl.protocol === "https:",
      });
    return response;
  } catch {
    return fail(
      "Não foi possível concluir. Confira o prazo e tente novamente.",
      503,
    );
  }
}
