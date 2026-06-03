require('dotenv/config');
console.log('requiring routes...');
const t=setTimeout(()=>{console.log('--ROUTES LOAD TIMEOUT 12s--');process.exit(2);},12000);
try { const r = require('./dist/routes'); clearTimeout(t); console.log('routes loaded OK', typeof r.default); process.exit(0);} catch(e){clearTimeout(t);console.log('ROUTES ERR',e.message);process.exit(1);}
