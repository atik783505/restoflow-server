const router=require('express').Router();
const bcrypt=require('bcryptjs');
const prisma=require('../prisma'); const {auth,requireRole}=require('../middleware/auth');
function safe(u){ const {passwordHash,...r}=u; return r; }
router.use(auth,requireRole('ADMIN'));
router.get('/',async(req,res)=>{
 const users=await prisma.user.findMany({where:{tenantId:req.user.tenantId,role:{in:['COUNTER','GENERAL','ADMIN']}},orderBy:{createdAt:'asc'}});
 res.json(users.map(safe));
});
router.post('/',async(req,res)=>{
 const {name,branchId,type,role,email,password,phone,homeAddress,designation,notes,avatarUrl}=req.body||{};
 const staffRole=type||role;
 if(!name||!branchId||!['COUNTER','GENERAL'].includes(staffRole))
   return res.status(400).json({error:'name, branchId and type COUNTER|GENERAL required'});
 const branch=await prisma.branch.findUnique({where:{id:branchId}});
 if(!branch||branch.tenantId!==req.user.tenantId) return res.status(403).json({error:'Forbidden: branch not in your tenant'});
 let data={tenantId:req.user.tenantId,branchId,role:staffRole,name,phone:phone||null,homeAddress:homeAddress||null,designation:designation||null,notes:notes||null,avatarUrl:avatarUrl||null};
 if(staffRole==='COUNTER'){
   if(!email||!password) return res.status(400).json({error:'COUNTER requires email and password'});
   data.email=String(email).toLowerCase(); data.passwordHash=await bcrypt.hash(password,10);
 } else {
   // GENERAL: roster/profile only, NO user login account credentials
   data.email=null; data.passwordHash=null;
 }
 try{ res.status(201).json(safe(await prisma.user.create({data}))); }
 catch(e){ res.status(409).json({error:'Email already exists'}); }
});
router.patch('/:id',async(req,res)=>{
 const staff=await prisma.user.findUnique({where:{id:req.params.id}});
 if(!staff||staff.tenantId!==req.user.tenantId) return res.status(403).json({error:'Forbidden'});
 const {name,phone,homeAddress,designation,notes,avatarUrl,branchId}=req.body||{};
 // Branch transfer only changes current branchId; past orders keep counterUserId + counterNameSnapshot, never rewritten
 if(branchId){
   const branch=await prisma.branch.findUnique({where:{id:branchId}});
   if(!branch||branch.tenantId!==req.user.tenantId) return res.status(403).json({error:'Forbidden: branch not in your tenant'});
 }
 const updated=await prisma.user.update({where:{id:staff.id},data:{
   name:name??staff.name,phone:phone??staff.phone,homeAddress:homeAddress??staff.homeAddress,
   designation:designation??staff.designation,notes:notes??staff.notes,avatarUrl:avatarUrl??staff.avatarUrl,
   branchId:branchId??staff.branchId}});
 res.json(safe(updated));
});
module.exports=router;
