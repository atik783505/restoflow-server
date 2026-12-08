const router=require('express').Router();
const prisma=require('../prisma'); const {auth,requireRole,assertBranchAccess}=require('../middleware/auth');
router.use(auth);
router.get('/',async(req,res)=>{
 const branchId=req.query.branchId||req.user.branchId;
 if(!branchId) return res.status(400).json({error:'branchId required'});
 const branch=await prisma.branch.findUnique({where:{id:String(branchId)}});
 if(!assertBranchAccess(req,res,branch)) return;
 res.json(await prisma.booking.findMany({where:{branchId:branch.id},include:{table:true},orderBy:{startAt:'asc'}}));
});
router.post('/',requireRole('COUNTER','ADMIN'),async(req,res)=>{
 const {branchId,tableId,customerName,customerPhone,startAt,endAt,feeAmount,feeType}=req.body||{};
 const bid=branchId||req.user.branchId;
 if(!bid||!tableId||!startAt) return res.status(400).json({error:'branchId, tableId, startAt required'});
 const branch=await prisma.branch.findUnique({where:{id:bid}});
 if(!assertBranchAccess(req,res,branch)) return;
 if(branch.isArchived) return res.status(409).json({error:'Archived branch cannot take new bookings'});
 const table=await prisma.diningTable.findUnique({where:{id:tableId}});
 if(!table||table.branchId!==branch.id) return res.status(400).json({error:'Table not in this branch'});
 const newStart=new Date(startAt);
 const newEnd=endAt?new Date(endAt):new Date(newStart.getTime()+90*60*1000); // default 90 minutes
 if(isNaN(newStart)||isNaN(newEnd)||newEnd<=newStart) return res.status(400).json({error:'Invalid startAt/endAt'});
 if(feeAmount&&!['ADVANCE','CHARGE'].includes(feeType)) return res.status(400).json({error:'feeType must be ADVANCE or CHARGE when feeAmount is set'});
 // Overlap block: existing.startAt < newEnd && existing.endAt > newStart
 const clash=await prisma.booking.findFirst({where:{tableId,status:{in:['BOOKED','SEATED']},
   startAt:{lt:newEnd},endAt:{gt:newStart}}});
 if(clash) return res.status(409).json({error:'Table already booked for overlapping time',bookingId:clash.id});
 const booking=await prisma.booking.create({data:{branchId:branch.id,tableId,customerName:customerName||null,
   customerPhone:customerPhone||null,startAt:newStart,endAt:newEnd,
   feeAmount:Number(feeAmount||0),feeType:feeAmount?feeType:null,status:'BOOKED'},include:{table:true}});
 res.status(201).json(booking);
});
const NEXT={BOOKED:['SEATED','CANCELLED'],SEATED:['COMPLETED','CANCELLED'],COMPLETED:[],CANCELLED:[]};
router.patch('/:id/status',requireRole('COUNTER','ADMIN'),async(req,res)=>{
 const {status}=req.body||{};
 const booking=await prisma.booking.findUnique({where:{id:req.params.id},include:{branch:true,table:true}});
 if(!booking) return res.status(404).json({error:'Booking not found'});
 if(!assertBranchAccess(req,res,booking.branch)) return;
 if(!(NEXT[booking.status]||[]).includes(status))
   return res.status(409).json({error:`Invalid transition ${booking.status} -> ${status}`});
 res.json(await prisma.booking.update({where:{id:booking.id},data:{status},include:{table:true}}));
});
module.exports=router;
