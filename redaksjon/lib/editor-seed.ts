import type { PoolClient } from "pg";
/** Bootstrap only. A later profile change must never recreate the old administrator address. */
export async function seedAdministrator(
  db: Pick<PoolClient, "query">,
  email: string,
) {
  await db.query(
    `INSERT INTO editors(email,name,role,can_publish,sites)
  SELECT $1,'Administrator','admin',true,ARRAY['folkedans','balladearkivet']
  WHERE NOT EXISTS(SELECT 1 FROM editors WHERE role='admin')
  ON CONFLICT(email) DO NOTHING`,
    [email],
  );
}
