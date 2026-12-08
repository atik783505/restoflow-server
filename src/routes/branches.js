const router=require('express').Router();
const prisma=require('../prisma'); const {auth,requireRole,assertBranchAccess}=require('../middleware/auth');
router.use(auth);
router.get('/',async(req,res)=>{
 if(req.user.role==='SUPER_ADMIN') return res.status(403).json({error:'Forbidden'});
 const where=req.user.role==='COUNTER'?{id:req.user.branchId}:{tenantId:req.user.tenantId};
 res.json(await prisma.branch.findMany({where,orderBy:{createdAt:'asc'}}));
});
router.post('/',requireRole('ADMIN'),async(req,res)=>{
 const {name,address,phone}=req.body||{};
 if(!name) return res.status(400).json({error:'name required'});
 res.status(201).json(await prisma.branch.create({data:{tenantId:req.user.tenantId,name,address:address||null,phone:phone||null}}));
});
router.patch('/:id',requireRole('ADMIN'),async(req,res)=>{
 const branch=await prisma.branch.findUnique({where:{id:req.params.id}});
 if(!assertBranchAccess(req,res,branch)) return;
 const {name,address,phone}=req.body||{};
 res.json(await prisma.branch.update({where:{id:branch.id},data:{name:name??branch.name,address:address??branch.address,phone:phone??branch.phone}}));
});
// Archive, never hard delete
router.post('/:id/archive',requireRole('ADMIN'),async(req,res)=>{
 const branch=await prisma.branch.findUnique({where:{id:req.params.id}});
 if(!assertBranchAccess(req,res,branch)) return;
 res.json(await prisma.branch.update({where:{id:branch.id},data:{isArchived:true}}));
});
router.post('/:id/unarchive',requireRole('ADMIN'),async(req,res)=>{
 const branch=await prisma.branch.findUnique({where:{id:req.params.id}});
 if(!assertBranchAccess(req,res,branch)) return;
 res.json(await prisma.branch.update({where:{id:branch.id},data:{isArchived:false}}));
});
module.exports=router;
