const router=require('express').Router();
const prisma=require('../prisma');
// Public branding boot: restaurant-web reads NEXT_PUBLIC_TENANT_ID and loads this
router.get('/:id/branding',async(req,res)=>{
 const t=await prisma.tenant.findUnique({where:{id:req.params.id}});
 if(!t) return res.status(404).json({error:'Tenant not found'});
 res.json({id:t.id,name:t.name,logoUrl:t.logoUrl,hqAddress:t.hqAddress,slogan:t.slogan,subdomain:t.subdomain});
});
module.exports=router;
