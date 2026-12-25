import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
import { transaction } from "../../../lib/database";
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
  z.object({ action: z.literal("read"), session }),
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
        invites = names.map((name) => ({ name, token: generate() }));
      await transaction(async (q) => {
        const [{ id }] = await q<{ id: string }>(
          "insert into awards.events(name,mode,deadline,organizer_hash) values($1,$2,$3,decode($4,'hex')) returning id",
          [name, modes[mode], deadline + "-03:00", hash(organizer)],
        );
        for (const [i, p] of invites.entries())
          await q(
            "insert into awards.participants(event_id,slot,name,invite_hash) values($1,$2,$3,decode($4,'hex'))",
            [id, i + 1, p.name, hash(p.token)],
          );
        for (const c of selected)
          await q(
            "insert into awards.categories(event_id,title,question,description) values($1,$2,$3,$4)",
            [id, c.title, c.question, c.description],
          );
        await q("update awards.events set opened_at=now() where id=$1", [id]);
      });
      return json({ organizer, invites });
    }
    const token =
      body.action === "join"
        ? body.token
        : req.cookies.get("award_" + body.session)?.value;
    if (!token) return fail("Abra novamente o link individual.", 401);
    const digest = hash(token);
    return await transaction(async (q) => {
      const [event] = await q<{
        id: string;
        name: string;
        deadline: Date;
        closed: boolean;
        slot: number | null;
      }>(
        `select e.id,e.name,e.deadline,e.deadline<=clock_timestamp() as closed,p.slot
 from awards.events e left join awards.participants p on e.id=p.event_id and p.invite_hash=decode($1,'hex')
 where e.opened_at is not null and (e.organizer_hash=decode($1,'hex') or p.slot is not null)`,
        [digest],
      );
      if (!event) return fail("Convite inválido ou premiação excluída.", 404);
      const { id, slot, closed } = event;
      if (body.action === "delete") {
        if (slot !== null)
          return fail("Apenas o organizador pode excluir.", 403);
        await q("delete from awards.events where id=$1", [id]);
        return json({ deleted: true });
      }
      if (body.action === "vote") {
        if (!slot || closed) return fail("Votação indisponível.", 403);
        const args = [id, body.category, slot];
        if (body.candidate === null)
          await q(
            "delete from awards.votes where event_id=$1 and category_id=$2 and voter=$3",
            args,
          );
        else
          await q(
            "insert into awards.votes(event_id,category_id,voter,candidate) values($1,$2,$3,$4) on conflict (event_id,category_id,voter) do update set candidate=excluded.candidate",
            [...args, body.candidate],
          );
      }
      const people = await q(
        "select slot,name from awards.participants where event_id=$1 order by slot",
        [id],
      );
      const categories = await q(
        `select c.id,c.title,c.question,c.description,v.candidate from awards.categories c left join awards.votes v on v.event_id=c.event_id and v.category_id=c.id and v.voter=$2 where c.event_id=$1 order by c.title`,
        [id, closed ? null : slot],
      );
      const counts = closed
        ? await q(
            "select category_id,candidate,count(*)::int as total from awards.votes where event_id=$1 group by category_id,candidate",
            [id],
          )
        : [];
      const sid = digest.slice(0, 24);
      const response = json({
        event,
        people,
        categories,
        counts,
        session: sid,
      });
      if (body.action === "join")
        response.cookies.set("award_" + sid, token, {
          httpOnly: true,
          path: "/api/evento",
          sameSite: "strict",
          secure:
            req.headers.get("x-forwarded-proto") === "https" ||
            req.nextUrl.protocol === "https:",
        });
      return response;
    });
  } catch {
    return fail(
      "Não foi possível concluir. Confira o prazo e tente novamente.",
      503,
    );
  }
}
