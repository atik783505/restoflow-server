// Asia/Dhaka is UTC+6 year-round (no DST). Business day starts at cutoff hour local.
function dhakaParts(date=new Date()){
 const d=new Date(date.getTime()+6*3600*1000);
 return {y:d.getUTCFullYear(),m:d.getUTCMonth(),day:d.getUTCDate()};
}
function businessStartUtc(y,m,day,cutoff){
 return new Date(Date.UTC(y,m,day,cutoff-6,0,0,0));
}
function periodRange(dateStr,period='day',cutoff=4){
 let base;
 if(dateStr){ const [y,m,d]=dateStr.split('-').map(Number); base={y,m:m-1,day:d}; }
 else base=dhakaParts();
 const {y,m,day}=base;
 if(period==='month'){
   const start=businessStartUtc(y,m,1,cutoff);
   const end=businessStartUtc(y,m+1,1,cutoff);
   return {start,end};
 }
 if(period==='week'){
   const dow=new Date(Date.UTC(y,m,day)).getUTCDay(); // 0 Sun
   const mondayOffset=(dow+6)%7;
   const start=businessStartUtc(y,m,day-mondayOffset,cutoff);
   const end=new Date(start.getTime()+7*24*3600*1000);
   return {start,end};
 }
 const start=businessStartUtc(y,m,day,cutoff);
 const end=new Date(start.getTime()+24*3600*1000);
 return {start,end};
}
module.exports={periodRange};
