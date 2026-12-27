import { db } from 'hatchable';
export const access='public';
export const methods=['POST'];
export default async function(req,res){
 const b=req.body||{};const code=String(b.tracking_code||'').trim().toUpperCase();const choice=String(b.satisfaction_status||'');
 if(!/^CN-[A-F0-9]{10}$/.test(code)||!['satisfied','not_satisfied'].includes(choice))return res.status(400).json({error:'Choose a valid tracking ID and confirmation.'});
 const status=choice==='satisfied'?'closed':'reopened';
 const q=await db.query("UPDATE civic_complaints SET satisfaction_status=$1,status=$2,updated_at=now() WHERE tracking_code=$3 AND status='waiting_confirmation' AND after_photo_key IS NOT NULL RETURNING id,tracking_code,status,satisfaction_status",[choice,status,code]);
 if(!q.rows.length)return res.status(409).json({error:'This complaint is not waiting for citizen confirmation.'});
 await db.query('INSERT INTO civic_updates(complaint_id,status,note) VALUES($1,$2,$3)',[q.rows[0].id,status,choice==='satisfied'?'Citizen confirmed the resolution.':'Citizen requested that the issue be reopened.']);
 return res.json({complaint:q.rows[0]});
}