const router=require('express').Router();
const prisma=require('../prisma'); const {auth,requireRole}=require('../middleware/auth');
const {periodRange}=require('../utils/finance');
router.use(auth,requireRole('ADMIN')); // COUNTER cannot access Admin finance -> 403
router.get('/',async(req,res)=>{
 const period=['day','week','month'].includes(req.query.period)?req.query.period:'day';
 const cutoff=Number(req.query.cutoffHour??process.env.BUSINESS_DAY_CUTOFF_HOUR??4);
 const {start,end}=periodRange(req.query.date,period,cutoff);
 // branch filter: single branch or all (archived branches remain selectable for history)
 let branchIds;
 if(req.query.branchId&&req.query.branchId!=='all'){
   const branch=await prisma.branch.findUnique({where:{id:String(req.query.branchId)}});
   if(!branch||branch.tenantId!==req.user.tenantId) return res.status(403).json({error:'Forbidden: branch not in your tenant'});
   branchIds=[branch.id];
 } else {
   const branches=await prisma.branch.findMany({where:{tenantId:req.user.tenantId},select:{id:true}});
   branchIds=branches.map(b=>b.id);
 }
 const orders=await prisma.order.findMany({where:{branchId:{in:branchIds},createdAt:{gte:start,lt:end}},include:{payments:true}});
 const bookings=await prisma.booking.findMany({where:{branchId:{in:branchIds},createdAt:{gte:start,lt:end},status:{not:'CANCELLED'}}});
 const paid=orders.filter(o=>o.status==='PAID');
 const voided=orders.filter(o=>o.status==='VOIDED');
 const refunded=orders.filter(o=>o.status==='REFUNDED');
 const grossPaidSales=paid.reduce((s,o)=>s+o.total,0);
 const paymentTotals={CASH:0,BKASH:0,NAGAD:0,CARD:0};
 for(const o of paid) for(const p of o.payments) paymentTotals[p.method]+=p.amount;
 const fees={ADVANCE:0,CHARGE:0};
 for(const b of bookings){ if(b.feeType&&b.feeAmount) fees[b.feeType]+=b.feeAmount; }
 res.json({
   timezone:'Asia/Dhaka',cutoffHour:cutoff,period,start:start.toISOString(),end:end.toISOString(),
   grossPaidSales,netPaidSales:grossPaidSales, // voided/refunded excluded from net
   orderCount:paid.length,
   avgOrderValue:paid.length?grossPaidSales/paid.length:0,
   paymentTotals,
   voided:{count:voided.length,total:voided.reduce((s,o)=>s+o.total,0)},
   refunded:{count:refunded.length,total:refunded.reduce((s,o)=>s+o.total,0)},
   bookingFees:fees
 });
});
module.exports=router;
