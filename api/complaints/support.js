import { db } from 'hatchable';
export const access='public';
export const methods=['POST'];
export default async function(req,res){
 const b=req.body||{};const code=String(b.tracking_code||'').trim().toUpperCase();const user=String(b.user_id||'');
 if(!/^CN-[A-F0-9]{10}$/.test(code)||!/^[a-f0-9-]{36}$/i.test(user))return res.status(400).json({error:'A valid tracking ID and browser support identity are required.'});
 const found=await db.query("SELECT id FROM civic_complaints WHERE tracking_code=$1 AND status NOT IN ('resolved','closed','rejected')",[code]);if(!found.rows.length)return res.status(404).json({error:'This report is no longer open for support.'});
 const id=found.rows[0].id;
 const result=await db.query("WITH added AS (INSERT INTO complaint_supports(complaint_id,user_id) VALUES($1,$2) ON CONFLICT(complaint_id,user_id) DO NOTHING RETURNING complaint_id) UPDATE civic_complaints SET support_count=support_count+1, priority_score=(CASE WHEN category IN ('drainage','water') THEN 30 WHEN category IN ('roads','lighting') THEN 20 ELSE 10 END)+(support_count+1)*5+GREATEST(0,FLOOR(EXTRACT(EPOCH FROM (now()-created_at))/86400)::int) WHERE id=$1 AND EXISTS(SELECT 1 FROM added) RETURNING tracking_code,support_count,priority_score",[id,user]);
 if(!result.rows.length)return res.status(409).json({error:'You have already supported this issue from this browser.'});
 return res.json({complaint:result.rows[0]});
}