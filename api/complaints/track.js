import {db,storage} from 'hatchable';
export const access='public';
export const methods=['GET'];
export default async function(req,res){
 const code=String(req.query.code||'').trim().toUpperCase();
 if(!/^CN-[A-F0-9]{10}$/.test(code))return res.status(400).json({error:'Enter a valid CivicNexus tracking ID.'});
 const result=await db.query("SELECT id,tracking_code,category,title,description,language,latitude,longitude,area_label,photo_key,after_photo_key,status,department,resolution_note,support_count,(CASE WHEN category IN ('drainage','water') THEN 30 WHEN category IN ('roads','lighting') THEN 20 ELSE 10 END)+support_count*5+GREATEST(0,FLOOR(EXTRACT(EPOCH FROM (now()-created_at))/86400)::int) AS priority_score,escalated,escalation_time,satisfaction_status,created_at,updated_at FROM civic_complaints WHERE tracking_code=$1",[code]);
 const c=result.rows[0];if(!c)return res.status(404).json({error:'No complaint found for that tracking ID.'});
 const updates=await db.query('SELECT status,note,created_at FROM civic_updates WHERE complaint_id=$1 ORDER BY created_at ASC',[c.id]);
 let photo_url=null,after_photo_url=null;try{if(c.photo_key)photo_url=await storage.url(c.photo_key);}catch(e){}try{if(c.after_photo_key)after_photo_url=await storage.url(c.after_photo_key);}catch(e){}
 delete c.photo_key;delete c.after_photo_key;return res.json({complaint:c,photo_url,after_photo_url,updates:updates.rows});
}