import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {seedDansevisur} from '../lib/dansevisur-seed.ts';
import {seedDances,seedTurdansPilot} from '../lib/dance-seed.ts';
import additions from '../data/dansevisur.json' with {type:'json'};

test('61 Garborg-oppføringar: additiv innlegging bevarer versjonar, tempo og redaksjonelle fjerningar',async()=>{
 const engine=new PGlite();
 try {
  await engine.exec(await readFile(new URL('../data/schema.sql',import.meta.url),'utf8'));
  const transaction=(work:any)=>engine.transaction(async db=>{
   await db.exec('SET LOCAL search_path TO redaksjon,public');
   return work({query:(sql:string,args:any[]=[])=>db.query(sql,args)});
  });
  await transaction(seedDances);await transaction(seedTurdansPilot);
  await transaction(async(db:any)=>{
   const before=(await db.query("SELECT to_jsonb(t) AS data FROM melody_tracks t WHERE id='fandango-austlandet'")).rows;
   await seedDansevisur(db);
   assert.deepEqual((await db.query("SELECT to_jsonb(t) AS data FROM melody_tracks t WHERE id='fandango-austlandet'")).rows,before);
   const covered=(await db.query("SELECT count(DISTINCT row_id)::int AS n FROM dance_melody_links WHERE group_id=ANY($1::text[])",[Array.from(new Set(additions.links.map(l=>l.group_id)))])).rows[0].n;
   assert.equal(covered,61);
   assert.equal((await db.query('SELECT count(*)::int AS n FROM dance_melody_links WHERE row_id=ANY($1::uuid[])',[additions.excluded_row_ids])).rows[0].n,0);
   await db.query("UPDATE melody_tracks SET tempo=91 WHERE id='nd-aasmund-fraegdegjaevar'");
   const link=additions.links.find(l=>l.group_id==='nd-aasmund-fraegdegjaevar')!;
   await db.query('DELETE FROM dance_melody_links WHERE row_id=$1 AND group_id=$2',[link.row_id,link.group_id]);
   const state=(await db.query('SELECT to_jsonb(t) AS data FROM melody_tracks t ORDER BY id')).rows;
   const versions=(await db.query('SELECT to_jsonb(t) AS data FROM melody_versions t ORDER BY id')).rows;
   await seedDansevisur(db);
   assert.deepEqual((await db.query('SELECT to_jsonb(t) AS data FROM melody_tracks t ORDER BY id')).rows,state);
   assert.deepEqual((await db.query('SELECT to_jsonb(t) AS data FROM melody_versions t ORDER BY id')).rows,versions);
   assert.equal((await db.query('SELECT count(*)::int AS n FROM dance_melody_links WHERE row_id=$1 AND group_id=$2',[link.row_id,link.group_id])).rows[0].n,0);
  });
 }finally{await engine.close();}
});
