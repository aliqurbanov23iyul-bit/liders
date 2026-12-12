import { readFileSync } from "node:fs";
import { createPool } from "./src/db/index";
import { add, issue, transaction } from "./src/middleware/auth";
try {
  await transaction(async (c) => {
    await c.query("select pg_advisory_xact_lock(778991)");
    if (process.argv[2] === "migrate") {
      if (!(await c.query("select to_regclass('musicians') as t")).rows[0].t)
        await c.query(
          readFileSync("drizzle/0000_tranquil_mandroid.sql", "utf8"),
        );
      if (!(await c.query("select to_regclass('invitations') as t")).rows[0].t)
        await c.query(readFileSync("auth.sql", "utf8"));
      await c.query("alter table invitations add column if not exists reusable boolean not null default false");
      await c.query("alter table invitations add column if not exists sealed_code text");
      await c.query("update invitations set invalidated=now() where not reusable and used_at is not null and invalidated is null");
      await c.query("create unique index if not exists member_current_code on invitations(member) where invalidated is null");
      const digest = process.env.INITIAL_INVITE_DIGEST;
      const name = process.env.INITIAL_ADMIN_NAME?.trim();
      if (digest && name && /^[a-f0-9]{64}$/.test(digest) &&
          !(await c.query("select id from musicians where access_role='admin'")).rowCount) {
        const member = await add(c, name, true);
        await c.query(
          "insert into invitations(member,digest,expires,reusable) values($1,$2,now()+interval '365 days',true)",
          [member, digest],
        );
        await c.query("insert into audit(actor,member,event) values($1,$1,'Kod yaradıldı')", [member]);
      }
      return;
    }
    const name = process.argv.slice(3).join(" ").trim();
    if (
      process.argv[2] !== "admin" ||
      !name ||
      (await c.query("select id from musicians where access_role='admin'"))
        .rowCount
    )
      throw Error("Adı yoxlayın. Yalnız ilk administrator yaradıla bilər.");
    const id = await add(c, name, true);
    return issue(c, id, id);
  }).then((code) => {
    if (code) console.log("Birdəfəlik administrator kodu (365 gün)", code);
  });
} finally {
  await createPool().end();
}
