const jwt=require('jsonwebtoken');
function auth(req,res,next){
 const h=req.headers.authorization||'';
 const token=h.startsWith('Bearer ')?h.slice(7):null;
 if(!token) return res.status(401).json({error:'Missing token'});
 try{ req.user=jwt.verify(token,process.env.JWT_SECRET||'dev-secret-change-me'); next(); }
 catch{ return res.status(401).json({error:'Invalid token'}); }
}
function requireRole(...roles){
 return (req,res,next)=>{
  if(!req.user || !roles.includes(req.user.role)) return res.status(403).json({error:'Forbidden'});
  next();
 };
}
// COUNTER may only touch own branch; ADMIN only own tenant branches (checked in routes with branch.tenantId)
function assertBranchAccess(req,res,branch){
 if(!branch){ res.status(404).json({error:'Branch not found'}); return false; }
 if(req.user.role==='COUNTER' && req.user.branchId!==branch.id){ res.status(403).json({error:'Forbidden: cross-branch'}); return false; }
 if(req.user.role==='ADMIN' && req.user.tenantId!==branch.tenantId){ res.status(403).json({error:'Forbidden: cross-tenant'}); return false; }
 return true;
}
module.exports={auth,requireRole,assertBranchAccess};
