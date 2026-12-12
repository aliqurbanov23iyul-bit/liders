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
    if (code) console.log("Birdəfəlik administrator kodu (15 dəqiqə)", code);
  });
} finally {
  await createPool().end();
}
