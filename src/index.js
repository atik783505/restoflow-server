require('dotenv').config();
const express=require('express'); const cors=require('cors');
const app=express();
const origins=(process.env.CORS_ORIGIN||'http://localhost:3000,http://localhost:3001').split(',').map(s=>s.trim()).filter(Boolean);
app.use(cors({origin:(origin,cb)=>{
  if(!origin||origins.includes(origin)||/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) return cb(null,true);
  return cb(new Error('Not allowed by CORS'));
}}));
app.use(express.json());
app.get('/',(req,res)=>res.json({ok:true,service:'restoflow-api'}));
app.get('/api/health',(req,res)=>res.json({ok:true,service:'restoflow-api'}));
app.post('/api/seed-temp',async(req,res)=>{
  if(!process.env.SEED_SECRET||req.headers['x-seed-secret']!==process.env.SEED_SECRET) return res.status(403).json({error:'Forbidden'});
  try{ const tenantId=await require('./seed').seed(); res.json({ok:true,tenantId}); }
  catch(e){ console.error(e); res.status(500).json({error:'Seed failed'}); }
});
app.use('/api/auth',require('./routes/auth').router);
app.use('/api/super',require('./routes/super'));
app.use('/api/tenants',require('./routes/tenant'));
app.use('/api/branches',require('./routes/branches'));
app.use('/api/staff',require('./routes/staff'));
app.use('/api/menu',require('./routes/menu'));
app.use('/api/tables',require('./routes/tables'));
app.use('/api/orders',require('./routes/orders'));
app.use('/api/bookings',require('./routes/bookings'));
app.use('/api/finance',require('./routes/finance'));
app.use((req,res)=>res.status(404).json({error:'Not found'}));
if(require.main===module){
  const port=process.env.PORT||5000;
  app.listen(port,()=>console.log(`Restoflow API on http://localhost:${port}`));
}
module.exports=app;
