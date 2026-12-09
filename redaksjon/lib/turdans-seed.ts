import additions from '../data/turdansar.json' with {type:'json'};
import {readMusicXml} from './musicxml.ts';

/** Add book scores once; subsequent migrations preserve editorial choices. */
export async function seedTurdansar(db:{query:(sql:string,args?:any[])=>Promise<any>}) {
  const introduced=new Set<string>();
  for(const track of additions.tracks) {
    const data=readMusicXml(track.xml,track.tempo,track.beat_unit).song;
    const result=await db.query(
      `INSERT INTO melody_tracks(id,title,variant,group_id,beat_unit,tempo,active_revision,instrument,source_label,source_url,generation)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT DO NOTHING RETURNING id`,
      [track.id,track.title,track.variant,track.group_id,track.beat_unit,track.tempo,
       track.revision,track.instrument,track.source_label,track.source_url,JSON.stringify(track.generation)]);
    if(!result.rows.length)continue;
    await db.query(
      `INSERT INTO melody_versions(id,track_id,xml,content_hash,data,status,base_version,reason)
       VALUES($1,$2,$3,$4,$5,'approved',1,$6)`,
      [track.revision,track.id,track.xml,track.content_hash,JSON.stringify(data),track.reason]);
    introduced.add(track.group_id);
  }
  const links=additions.links.filter(link=>introduced.has(link.group_id)||
    (introduced.has('nft-001')&&link.group_id==='fandango-fra-austlandet'));
  if(links.length)await db.query(
    `INSERT INTO dance_melody_links(row_id,group_id)
     SELECT row_id,group_id FROM jsonb_to_recordset($1::jsonb) AS link(row_id uuid,group_id text)
     ON CONFLICT DO NOTHING`,[JSON.stringify(links)]);
}
