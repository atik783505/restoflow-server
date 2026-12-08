const router=require('express').Router();
const bcrypt=require('bcryptjs');
const prisma=require('../prisma'); const {auth,requireRole}=require('../middleware/auth');
router.use(auth,requireRole('SUPER_ADMIN'));
router.get('/tenants',async(req,res)=>{ res.json(await prisma.tenant.findMany({orderBy:{createdAt:'desc'}})); });
router.post('/tenants',async(req,res)=>{
 const {name,logoUrl,hqAddress,subdomain,slogan}=req.body||{};
 if(!name||!logoUrl||!hqAddress||!subdomain) return res.status(400).json({error:'name, logoUrl, hqAddress, subdomain required'});
 try{ const t=await prisma.tenant.create({data:{name,logoUrl,hqAddress,subdomain:String(subdomain).toLowerCase(),slogan:slogan||null}}); res.status(201).json(t); }
 catch(e){ res.status(409).json({error:'Subdomain already exists or invalid data'}); }
});
router.post('/tenants/:id/admin',async(req,res)=>{
 const {name,email,password}=req.body||{};
 if(!email||!password) return res.status(400).json({error:'email and password required'});
 const tenant=await prisma.tenant.findUnique({where:{id:req.params.id}});
 if(!tenant) return res.status(404).json({error:'Tenant not found'});
 const passwordHash=await bcrypt.hash(password,10);
 try{
  const user=await prisma.user.create({data:{tenantId:tenant.id,role:'ADMIN',name:name||'Admin',email:String(email).toLowerCase(),passwordHash}});
  const {passwordHash:_omit,...safe}=user; res.status(201).json(safe);
 }catch(e){ res.status(409).json({error:'Email already exists'}); }
});
module.exports=router;
