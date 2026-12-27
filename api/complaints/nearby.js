import { db } from 'hatchable';
export const access = 'public';
export const methods = ['GET'];
export default async function(req,res){
 const category=String(req.query.category||'');const lat=Number(req.query.latitude);const lng=Number(req.query.longitude);
 if(!['roads','water','drainage','lighting','waste','other'].includes(category)||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return res.status(400).json({error:'Choose a category and valid map location.'});
 const q=await db.query("SELECT * FROM (SELECT id,tracking_code,title,category,status,department,latitude,longitude,area_label,support_count,priority_score,created_at,(6371000*2*ASIN(SQRT(LEAST(1,POWER(SIN(RADIANS(latitude-$2)/2),2)+COS(RADIANS($2))*COS(RADIANS(latitude))*POWER(SIN(RADIANS(longitude-$3)/2),2))))) AS distance_m FROM civic_complaints WHERE category=$1 AND status NOT IN ('resolved','closed','rejected') AND latitude BETWEEN $2-0.004 AND $2+0.004 AND longitude BETWEEN $3-0.004 AND $3+0.004) nearby WHERE distance_m<=300 ORDER BY distance_m ASC LIMIT 10",[category,lat,lng]);
 return res.json({matches:q.rows});
}