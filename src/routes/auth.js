const router=require('express').Router();
const bcrypt=require('bcryptjs'); const jwt=require('jsonwebtoken');
const prisma=require('../prisma'); const {auth}=require('../middleware/auth');
function publicUser(u){ const {passwordHash,...rest}=u; return rest; }
router.post('/login',async(req,res)=>{
 try{
  const {email,password}=req.body||{};
  if(!email||!password) return res.status(400).json({error:'email and password required'});
  const user=await prisma.user.findUnique({where:{email:String(email).toLowerCase()}});
  // GENERAL staff have no login account and must never log in
  if(!user || user.role==='GENERAL' || !user.passwordHash || !user.isActive)
    return res.status(403).json({error:'Login not allowed for this account'});
  const ok=await bcrypt.compare(password,user.passwordHash);
  if(!ok) return res.status(401).json({error:'Invalid credentials'});
  const token=jwt.sign({id:user.id,role:user.role,tenantId:user.tenantId,branchId:user.branchId,name:user.name},
    process.env.JWT_SECRET||'dev-secret-change-me',{expiresIn:'7d'});
  res.json({token,user:publicUser(user)});
 }catch(e){ console.error(e); res.status(500).json({error:'Login failed'}); }
});
router.get('/me',auth,async(req,res)=>{
 const user=await prisma.user.findUnique({where:{id:req.user.id}});
 if(!user) return res.status(404).json({error:'User not found'});
 res.json({user:publicUser(user)});
});
module.exports={router,publicUser};
