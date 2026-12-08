require('dotenv').config();
const bcrypt=require('bcryptjs'); const prisma=require('./prisma');
async function seed(){
 const hash=await bcrypt.hash('Admin123!',10);
 const counterHash=await bcrypt.hash('Counter123!',10);
 const superHash=await bcrypt.hash('Super123!',10);
 await prisma.user.upsert({where:{email:'super@restoflow.app'},update:{},create:{role:'SUPER_ADMIN',name:'Super Admin',email:'super@restoflow.app',passwordHash:superHash}});
 let tenant=await prisma.tenant.findUnique({where:{subdomain:'demo.restoflow.app'}});
 if(!tenant) tenant=await prisma.tenant.create({data:{name:'Demo Restaurant',logoUrl:'https://placehold.co/200x200/png?text=Demo',hqAddress:'Dhaka, Bangladesh',slogan:'Rokto na, khabar din!',subdomain:'demo.restoflow.app'}});
 await prisma.user.upsert({where:{email:'admin@demo.com'},update:{},create:{tenantId:tenant.id,role:'ADMIN',name:'Demo Admin',email:'admin@demo.com',passwordHash:hash}});
 let branch=await prisma.branch.findFirst({where:{tenantId:tenant.id,name:'Main Branch'}});
 if(!branch) branch=await prisma.branch.create({data:{tenantId:tenant.id,name:'Main Branch',address:'Dhaka'}});
 await prisma.user.upsert({where:{email:'counter@demo.com'},update:{},create:{tenantId:tenant.id,branchId:branch.id,role:'COUNTER',name:'Demo Counter',email:'counter@demo.com',passwordHash:counterHash,designation:'Counter Staff'}});
 const general=await prisma.user.findFirst({where:{tenantId:tenant.id,role:'GENERAL',name:'Demo Waiter'}});
 if(!general) await prisma.user.create({data:{tenantId:tenant.id,branchId:branch.id,role:'GENERAL',name:'Demo Waiter',designation:'Waiter'}});
 const items=[['Chicken Biryani','Main',320],['Beef Cheese Burger','Fast Food',280],['Thai Fried Rice','Main',300],['Cold Drink','Drinks',60]];
 for(const [name,category,basePrice] of items){
   const ex=await prisma.menuItem.findFirst({where:{tenantId:tenant.id,name}});
   if(!ex) await prisma.menuItem.create({data:{tenantId:tenant.id,name,category,basePrice}});
 }
 for(let i=1;i<=8;i++){
   await prisma.diningTable.upsert({where:{branchId_code:{branchId:branch.id,code:'T-0'+i}},update:{},create:{branchId:branch.id,code:'T-0'+i,capacity:4}});
 }
 console.log('Seeded. Tenant ID (use as NEXT_PUBLIC_TENANT_ID):',tenant.id);
 return tenant.id;
 console.log('Demo logins: super@restoflow.app/Super123!  admin@demo.com/Admin123!  counter@demo.com/Counter123!');
}
if(require.main===module){ seed().finally(()=>prisma.$disconnect()); }
module.exports={seed};
