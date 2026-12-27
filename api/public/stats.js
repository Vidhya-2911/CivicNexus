import {db} from 'hatchable';
export const access='public';export const methods=['GET'];
export default async function(req,res){
 const q=await db.query("SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE status IN ('closed','resolved'))::int AS resolved,COUNT(*) FILTER(WHERE status NOT IN ('closed','resolved','rejected'))::int AS open,COUNT(*) FILTER(WHERE escalated=true)::int AS escalated FROM civic_complaints");
 const d=q.rows[0]||{total:0,resolved:0,open:0,escalated:0};
 return res.json({...d,resolution_rate:d.total?Math.round(d.resolved/d.total*100):0});
}
