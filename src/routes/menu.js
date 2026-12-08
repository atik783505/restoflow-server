const router=require('express').Router();
const prisma=require('../prisma'); const {auth,requireRole}=require('../middleware/auth');
router.use(auth);
router.get('/',async(req,res)=>{
 if(!req.user.tenantId) return res.status(403).json({error:'Forbidden'});
 const onlyActive=req.query.active==='1'||req.user.role==='COUNTER';
 res.json(await prisma.menuItem.findMany({where:{tenantId:req.user.tenantId,...(onlyActive?{isActive:true}:{})},orderBy:[{category:'asc'},{name:'asc'}]}));
});
router.post('/',requireRole('ADMIN'),async(req,res)=>{
 const {name,category,basePrice}=req.body||{};
 if(!name||!category||basePrice==null) return res.status(400).json({error:'name, category, basePrice required'});
 res.status(201).json(await prisma.menuItem.create({data:{tenantId:req.user.tenantId,name,category,basePrice:Number(basePrice)}}));
});
router.patch('/:id',requireRole('ADMIN'),async(req,res)=>{
 const item=await prisma.menuItem.findUnique({where:{id:req.params.id}});
 if(!item||item.tenantId!==req.user.tenantId) return res.status(403).json({error:'Forbidden'});
 const {name,category,basePrice,isActive}=req.body||{};
 res.json(await prisma.menuItem.update({where:{id:item.id},data:{name:name??item.name,category:category??item.category,basePrice:basePrice!=null?Number(basePrice):item.basePrice,isActive:isActive??item.isActive}}));
});
module.exports=router;
