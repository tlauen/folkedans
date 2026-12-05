import {seedMelodies} from './melody-seed.ts';
import additions from '../data/songdansar-publisering.json' with {type:'json'};

// Establish links only when a group is first introduced. Later migrations must
// preserve editorial removals, active revisions, tempo and feedback.
export async function seedSongdansar(db:{query:(sql:string,args?:any[])=>Promise<any>}) {
  const existing=await db.query('SELECT DISTINCT group_id FROM melody_tracks');
  const known=new Set(existing.rows.map((row:{group_id:string})=>row.group_id));
  const newLinks=additions.links.filter(link=>!known.has(link.group_id));
  await seedMelodies(db);
  if(newLinks.length) await db.query(
    `INSERT INTO dance_melody_links(row_id,group_id)
     SELECT row_id,group_id FROM jsonb_to_recordset($1::jsonb) AS link(row_id uuid,group_id text)
     ON CONFLICT DO NOTHING`,[JSON.stringify(newLinks)]);
}
