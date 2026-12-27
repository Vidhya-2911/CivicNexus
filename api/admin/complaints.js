import {db,storage} from 'hatchable';
import crypto from 'node:crypto';
export const access='admin';
export const methods=['GET','PUT'];
export default async function(req,res){
 if(req.method==='GET'){
  await db.query("UPDATE civic_complaints SET priority_score=(CASE WHEN category IN ('drainage','water') THEN 30 WHEN category IN ('roads','lighting') THEN 20 ELSE 10 END)+support_count*5+GREATEST(0,FLOOR(EXTRACT(EPOCH FROM (now()-created_at))/86400)::int) WHERE status NOT IN ('closed','resolved','rejected')");
  const q=await db.query("SELECT id,tracking_code,category,title,description,latitude,longitude,area_label,status,department,support_count,priority_score,escalated,escalation_time,created_at,updated_at,photo_key,after_photo_key FROM civic_complaints ORDER BY priority_score DESC,created_at ASC LIMIT 300");
  const complaints=[];for(const c of q.rows){c.before_photo_url=null;c.after_photo_url=null;try{if(c.photo_key)c.before_photo_url=await storage.url(c.photo_key);}catch(e){}try{if(c.after_photo_key)c.after_photo_url=await storage.url(c.after_photo_key);}catch(e){}delete c.photo_key;delete c.after_photo_key;complaints.push(c);}return res.json({complaints});
 }
 const b=req.body||{};const id=Number(b.id);let status=String(b.status||'');const note=String(b.note||'').trim().slice(0,500);
 if(!Number.isInteger(id)||id<1||!['assigned','in_progress','resolved','rejected','reopened'].includes(status))return res.status(400).json({error:'Invalid complaint or status.'});
 let afterKey=null;if(b.after_photo_data){const m=String(b.after_photo_data).match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);if(!m)return res.status(415).json({error:'After photo must be JPG, PNG, or WebP.'});const bin=atob(m[2]);if(bin.length>1400000)return res.status(413).json({error:'After photo is too large.'});const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);const ext=m[1]==='image/jpeg'?'jpg':m[1]==='image/png'?'png':'webp';afterKey='civic-after/'+crypto.randomUUID()+'.'+ext;await storage.put(afterKey,bytes,m[1]);}
 if(status==='resolved'){if(!afterKey)return res.status(400).json({error:'Upload an after photo before requesting resolution confirmation.'});status='waiting_confirmation';}
 const sets=afterKey?'status=$1,resolution_note=$2,after_photo_key=$3,satisfaction_status=NULL,updated_at=now(),escalated=false':'status=$1,resolution_note=$2,updated_at=now()';const params=afterKey?[status,note,afterKey,id]:[status,note,id];
 const q=await db.query('UPDATE civic_complaints SET '+sets+' WHERE id=$'+params.length+' RETURNING id,tracking_code,status,updated_at,priority_score,escalated',[...params]);if(!q.rows.length)return res.status(404).json({error:'Complaint not found.'});
 const updateNote=note||(status==='waiting_confirmation'?'Authority uploaded completion proof. Awaiting citizen confirmation.':'Status changed to '+status.replace('_',' ')+'.');await db.query('INSERT INTO civic_updates(complaint_id,status,note) VALUES($1,$2,$3)',[id,status,updateNote]);return res.json({complaint:q.rows[0]});
}