import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
  randomInt,
  randomUUID,
  createHash,
  createHmac,
} from "node:crypto";
import type { PoolClient } from "pg";
import type { Express, Request, Response, RequestHandler } from "express";
import type { IncomingMessage } from "node:http";
import { createPool } from "../db/index.ts";
import type { musicians } from "../db/schema.ts";
export type MusicianRecord = typeof musicians.$inferSelect;
export interface AuthRequest extends Request {
  musician?: MusicianRecord;
  sid?: number;
}
const pool = createPool();
const secret = process.env.AUTH_SECRET;
if (!secret || secret.length < 32) throw Error("AUTH_SECRET tələb olunur");
const keyed = (s: string) =>
  createHmac("sha256", secret!).update(s).digest("hex");
const codeKey = Buffer.from(hkdfSync("sha256", secret, "lider-s", "invite-display-v1", 32));
function seal(code: string, member: number) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", codeKey, iv);
  cipher.setAAD(Buffer.from(member + ":" + keyed(code)));
  const body = Buffer.concat([cipher.update(code, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}
function reveal(value: string, member: number, digest: string) {
  const data = Buffer.from(value, "base64");
  const cipher = createDecipheriv("aes-256-gcm", codeKey, data.subarray(0,12));
  cipher.setAuthTag(data.subarray(12,28));
  cipher.setAAD(Buffer.from(member + ":" + digest));
  return Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString("utf8");
}
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export const origin = process.env.APP_ORIGIN || "http://127.0.0.1:3000";
const secure = origin.startsWith("https://");
if (!secure && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin))
  throw Error("HTTPS tələb olunur");
const key = secure ? "__Host-lider" : "lider";
const options = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure,
  path: "/",
  maxAge: 31536000000,
};
export async function transaction<T>(fn: (c: PoolClient) => Promise<T>) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const out = await fn(c);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
const log = (c: PoolClient, a: number, m: number, event: string) =>
  c.query("insert into audit(actor,member,event) values($1,$2,$3)", [
    a,
    m,
    event,
  ]);
const initials = (s: string) =>
  s
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toLocaleUpperCase("az");
export async function add(
  c: PoolClient,
  name: string,
  admin = false,
  actor?: number,
) {
  const id = (
    await c.query(
      "insert into musicians(uid,name,role,initials,avatar_color,email,active,access_role) values($1,$2,$3,$4,'#1E5EFF','',true,$5) returning id",
      [
        randomUUID(),
        name,
        admin ? "Administrator" : "Musiqiçi",
        initials(name),
        admin ? "admin" : "musician",
      ],
    )
  ).rows[0].id;
  await log(c, actor || id, id, "Hesab yaradıldı");
  return id;
}
export async function issue(c: PoolClient, a: number, m: number) {
  await c.query(
    "update invitations set invalidated=now() where member=$1  and invalidated is null",
    [m],
  );
  for (let i = 0; i < 20; i++) {
    const code = String(randomInt(1000000)).padStart(6, "0");
    if (
      (
        await c.query(
          "insert into invitations(member,digest,expires,reusable,sealed_code) values($1,$2,now()+interval '365 days',true,$3) on conflict(digest) do nothing",
          [m, keyed(code), seal(code,m)],
        )
      ).rowCount
    ) {
      await log(c, a, m, "Kod yaradıldı");
      return code;
    }
  }
  throw Error();
}
const token = (r: IncomingMessage) =>
  r.headers.cookie
    ?.split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith(key + "="))
    ?.slice(key.length + 1);
export async function session(r: IncomingMessage, res?: Response) {
  const t = token(r);
  if (!t) return;
  const cols =
    'm.id,m.name,m.initials,m.avatar_color as "avatarColor",m.role,m.access_role as "accessRole",s.id as sid';
  const cond =
    "s.member=m.id and m.active and m.access_role is not null and s.digest=$1 and s.revoked is null and s.expires>now()";
  const row = (
    await pool.query(
      res
        ? "update sessions s set seen=now(),expires=now()+interval '8760 hours' from musicians m where " +
            cond +
            " returning " +
            cols
        : "select " + cols + " from sessions s,musicians m where " + cond,
      [digest(t)],
    )
  ).rows[0];
  if (row && res) res.cookie(key, t, options);
  return row;
}
const wrap =
  (fn: (r: AuthRequest, s: Response) => Promise<unknown>): RequestHandler =>
  (r, s, next) => {
    fn(r, s).catch(next);
  };
export function install(app: Express) {
  app.use("/api", (r, s, next) => {
    s.set("Cache-Control", "no-store");
    if (
      r.headers.host !== new URL(origin).host ||
      r.headers["sec-fetch-site"] === "cross-site" ||
      (r.method !== "GET" &&
        (r.headers.origin !== origin || r.headers["x-lider"] !== "1"))
    )
      return void s.sendStatus(403);
    next();
  });
  app.post(
    "/api/login",
    wrap(async (r, s) => {
      const t = randomBytes(32).toString("hex");
      const status = await transaction(async (c) => {
        await c.query("delete from attempts where until_at<=now()");
        for (const [b, max] of [
          ["global", 40],
          [keyed("ip" + (process.env.VERCEL ? r.headers["x-vercel-forwarded-for"] || r.ip : r.ip)), 6],
        ] as const) {
          const n = (
            await c.query(
              "insert into attempts values($1,now()+interval '15 minutes',1) on conflict(bucket) do update set n=attempts.n+1 returning n",
              [b],
            )
          ).rows[0].n;
          if (n > max) return 429;
        }
        const code = r.body?.code;
        if (typeof code !== "string" || !/^\d{6}$/.test(code)) return 401;
        const h = keyed(code);
        const m = (
          await c.query(
            "select m.id from musicians m join invitations i on m.id=i.member where i.digest=$1 and m.active and m.access_role is not null for update of m",
            [h],
          )
        ).rows[0]?.id;
        if (
          !m ||
          !(
            await c.query(
              "update invitations set used_at=now(),sealed_code=case when reusable then $2 else null end where digest=$1 and (reusable or used_at is null) and invalidated is null and expires>clock_timestamp()",
              [h,seal(code,m)],
            )
          ).rowCount
        )
          return 401;
        await c.query(
          "insert into sessions(member,digest,device,expires) values($1,$2,$3,now()+interval '8760 hours')",
          [m, digest(t), r.headers["user-agent"]?.slice(0, 180)],
        );
        await log(c, m, m, "Kod istifadə edildi");
        await log(c, m, m, "Sistemə giriş");
        await c.query("update attempts set n=n-1 where bucket in ($1,$2)", [
          "global",
          keyed("ip" + (process.env.VERCEL ? r.headers["x-vercel-forwarded-for"] || r.ip : r.ip)),
        ]);
        return 200;
      });
      if (status === 200) s.cookie(key, t, options);
      s.status(status).json({
        error:
          status === 429
            ? "Çox cəhd etdiniz. 15 dəqiqə sonra yenidən sınayın."
            : status === 401
              ? "Kod səhvdir və ya artıq qüvvədə deyil."
              : undefined,
      });
    }),
  );
  app.use("/api", (r: AuthRequest, s, next) => {
    session(r, s)
      .then((u) => {
        if (!u) return void s.status(401).json({ error: "Giriş tələb olunur" });
        r.sid = u.sid;
        delete u.sid;
        r.musician = u;

        next();
      })
      .catch(next);
  });
  app.post(
    "/api/logout",
    wrap(async (r, s) => {
      await transaction(async (c) => {
        await c.query("update sessions set revoked=now() where id=$1", [r.sid]);
        await log(c, r.musician!.id, r.musician!.id, "Çıxış");
      });
      s.clearCookie(key, { path: "/", secure }).json({ ok: true });
    }),
  );
  app.use("/api/admin", (r: AuthRequest, s, next) => {
    if (process.env.ENABLE_ADMIN_PANEL !== "true" || r.musician?.accessRole !== "admin") return void s.sendStatus(403);
    next();
  });
  app.get(
    "/api/admin",
    wrap(async (r, s) => {
      const rows = async (q: string) => (await pool.query(q)).rows;
      s.json({
        sid: r.sid,
        members: await rows(
          "select id,name,active,access_role,(select max(seen) from sessions where member=m.id) seen from musicians m where access_role is not null order by id",
        ),
        invites: (await rows(
          "select id,member,created,expires,digest,sealed_code,ceil(extract(epoch from (expires-now()))/86400)::int as days,case when invalidated is not null then 'Ləğv edildi' when expires<=now() then 'Vaxtı bitdi' else 'Aktiv' end status from invitations order by id desc",
        )).map(({digest,sealed_code,...item})=>({
          ...item,
          code: r.query.codes==="1" && item.status==="Aktiv" && sealed_code
            ? reveal(sealed_code,item.member,digest) : undefined
        })),
        sessions: await rows(
          "select id,member,device,created,seen,expires from sessions where revoked is null and expires>now() order by seen desc",
        ),
        events: await rows(
          "select id,actor,member,event,created from audit order by id desc limit 300",
        ),
      });
    }),
  );
  app.post(
    "/api/admin",
    wrap(async (r, s) => {
      const { action, id, target } = r.body || {},
        a = r.musician!.id;
      const name =
        typeof r.body?.name === "string" ? r.body.name.trim().slice(0, 90) : "";
      const result = await transaction(async (c) => {
        if (action === "add" && name)
          return { id: await add(c, name, false, a) };
        if (!Number.isInteger(id)) return;
        const m = (
          await c.query(
            "select * from musicians where id=$1 and access_role is not null for update",
            [id],
          )
        ).rows[0];
        if (!m) return;
        if (action === "invite" && m.active)
          return { code: await issue(c, a, id) };
        let event = "";
        if (action === "edit" && name) {
          await c.query(
            "update musicians set name=$2,initials=$3 where id=$1",
            [id, name, initials(name)],
          );
          event = "Ad dəyişdirildi";
        } else if (action === "toggle" && id !== a) {
          await c.query("update musicians set active=not active where id=$1", [
            id,
          ]);
          if (m.active) {
            await c.query(
              "update sessions set revoked=now() where member=$1 and revoked is null",
              [id],
            );
            await c.query(
              "update invitations set invalidated=now() where member=$1  and invalidated is null",
              [id],
            );
          }
          event = m.active ? "Hesab deaktiv edildi" : "Hesab aktiv edildi";
        } else if (action === "invalidate" && Number.isInteger(target)) {
          await c.query(
            "update invitations set invalidated=now() where member=$1 and id=$2 ",
            [id, target],
          );
          event = "Kod ləğv edildi";
        } else if (
          action === "all" ||
          (action === "revoke" && Number.isInteger(target))
        ) {
          await c.query(
            "update sessions set revoked=now() where member=$1 and ($2::int is null or id=$2) and revoked is null",
            [id, action === "all" ? null : target],
          );
          event = "Sessiya bağlandı";
        } else return;
        await log(c, a, id, event);
        return { ok: true };
      });
      s.status(result ? 200 : 400).json(
        result || { error: "Məlumatları yoxlayın" },
      );
    }),
  );
}

