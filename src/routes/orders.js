const router=require('express').Router();
const prisma=require('../prisma'); const {auth,requireRole,assertBranchAccess}=require('../middleware/auth');
const METHODS=['CASH','BKASH','NAGAD','CARD'];
router.use(auth);
async function nextReceipt(){
 // Unique sequential receipt number (global counter; Mongo upsert+increment)
 const c=await prisma.receiptCounter.upsert({where:{key:'receipt'},create:{key:'receipt',seq:1},update:{seq:{increment:1}}});
 return {seq:c.seq,number:'RF-'+String(c.seq).padStart(6,'0')};
}
router.get('/',async(req,res)=>{
 const branchId=req.query.branchId||req.user.branchId;
 let where={};
 if(branchId){
   const branch=await prisma.branch.findUnique({where:{id:String(branchId)}});
   if(!assertBranchAccess(req,res,branch)) return;
   where.branchId=branch.id;
 } else if(req.user.role==='ADMIN'){
   const branches=await prisma.branch.findMany({where:{tenantId:req.user.tenantId},select:{id:true}});
   where.branchId={in:branches.map(b=>b.id)};
 } else return res.status(403).json({error:'Forbidden'});
 res.json(await prisma.order.findMany({where,include:{items:true,payments:true,branch:true},orderBy:{createdAt:'desc'},take:100}));
});
router.get('/:id',async(req,res)=>{
 const order=await prisma.order.findUnique({where:{id:req.params.id},include:{items:true,payments:true,branch:{include:{tenant:true}}}});
 if(!order) return res.status(404).json({error:'Order not found'});
 if(!assertBranchAccess(req,res,order.branch)) return;
 res.json(order);
});
// Counter POS checkout. customerPhone optional, never blocks.
router.post('/',requireRole('COUNTER','ADMIN'),async(req,res)=>{
 try{
  const {branchId,customerPhone,items,payments}=req.body||{};
  const bid=branchId||req.user.branchId;
  if(!bid||!Array.isArray(items)||items.length===0) return res.status(400).json({error:'branchId and items required'});
  const branch=await prisma.branch.findUnique({where:{id:bid}});
  if(!assertBranchAccess(req,res,branch)) return;
  if(branch.isArchived) return res.status(409).json({error:'Archived branch cannot take new orders'});
  const menu=await prisma.menuItem.findMany({where:{id:{in:items.map(i=>i.menuItemId)},tenantId:branch.tenantId,isActive:true}});
  if(menu.length!==items.length) return res.status(400).json({error:'POS can only select active menu items'});
  const byId=Object.fromEntries(menu.map(m=>[m.id,m]));
  let total=0;
  const lines=items.map(i=>{
    const m=byId[i.menuItemId]; const qty=Math.max(1,parseInt(i.quantity||1,10));
    const lineTotal=m.basePrice*qty; total+=lineTotal;
    // Snapshot item name + unit price so later menu edits never alter old receipts
    return {menuItemId:m.id,nameSnapshot:m.name,unitPriceSnapshot:m.basePrice,quantity:qty,lineTotal};
  });
  total=Math.round(total*100)/100;
  if(!Array.isArray(payments)||payments.length===0) return res.status(400).json({error:'At least one payment required'});
  for(const p of payments){ if(!METHODS.includes(p.method)||!(Number(p.amount)>0)) return res.status(400).json({error:'Invalid payment method/amount'}); }
  const paid=Math.round(payments.reduce((s,p)=>s+Number(p.amount),0)*100)/100;
  if(paid!==total) return res.status(400).json({error:`Split payments sum (${paid}) must equal total (${total})`});
  const {seq,number}=await nextReceipt();
  const order=await prisma.order.create({data:{
    branchId:branch.id,counterUserId:req.user.id,counterNameSnapshot:req.user.name||null,
    customerPhone:customerPhone||null,subtotal:total,total,status:'PAID',
    receiptNumber:number,receiptSeq:seq,
    items:{create:lines},payments:{create:payments.map(p=>({method:p.method,amount:Number(p.amount)}))}
  },include:{items:true,payments:true,branch:{include:{tenant:true}}}});
  res.status(201).json(order);
 }catch(e){ console.error(e); res.status(500).json({error:'Checkout failed'}); }
});
// Never hard-delete orders: VOIDED / REFUNDED with required reason
router.post('/:id/void',requireRole('COUNTER','ADMIN'),async(req,res)=>{ await mark(req,res,'VOIDED'); });
router.post('/:id/refund',requireRole('COUNTER','ADMIN'),async(req,res)=>{ await mark(req,res,'REFUNDED'); });
async function mark(req,res,status){
 const {reason}=req.body||{};
 if(!reason||!String(reason).trim()) return res.status(400).json({error:'reason is required'});
 const order=await prisma.order.findUnique({where:{id:req.params.id},include:{branch:true}});
 if(!order) return res.status(404).json({error:'Order not found'});
 if(!assertBranchAccess(req,res,order.branch)) return;
 res.json(await prisma.order.update({where:{id:order.id},data:{status,voidReason:String(reason)},include:{items:true,payments:true}}));
}
module.exports=router;
