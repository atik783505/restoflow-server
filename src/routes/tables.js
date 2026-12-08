const router=require('express').Router();
const prisma=require('../prisma'); const {auth,requireRole,assertBranchAccess}=require('../middleware/auth');
router.use(auth);
router.get('/',async(req,res)=>{
 const branchId=req.query.branchId||req.user.branchId;
 if(!branchId) return res.status(400).json({error:'branchId required'});
 const branch=await prisma.branch.findUnique({where:{id:String(branchId)}});
 if(!assertBranchAccess(req,res,branch)) return;
 res.json(await prisma.diningTable.findMany({where:{branchId:branch.id},orderBy:{code:'asc'}}));
});
router.post('/',requireRole('ADMIN','COUNTER'),async(req,res)=>{
 const {branchId,code,capacity}=req.body||{};
 if(!branchId||!code) return res.status(400).json({error:'branchId and code required'});
 const branch=await prisma.branch.findUnique({where:{id:branchId}});
 if(!assertBranchAccess(req,res,branch)) return;
 try{ res.status(201).json(await prisma.diningTable.create({data:{branchId,code:String(code),capacity:Number(capacity||4)}})); }
 catch(e){ res.status(409).json({error:'Table code must be unique per branch'}); }
});
router.patch('/:id',requireRole('ADMIN','COUNTER'),async(req,res)=>{
 const table=await prisma.diningTable.findUnique({where:{id:req.params.id}});
 if(!table) return res.status(404).json({error:'Table not found'});
 const branch=await prisma.branch.findUnique({where:{id:table.branchId}});
 if(!assertBranchAccess(req,res,branch)) return;
 const {code,capacity,isActive}=req.body||{};
 try{ res.json(await prisma.diningTable.update({where:{id:table.id},data:{code:code??table.code,capacity:capacity!=null?Number(capacity):table.capacity,isActive:isActive??table.isActive}})); }
 catch(e){ res.status(409).json({error:'Table code must be unique per branch'}); }
});
module.exports=router;
