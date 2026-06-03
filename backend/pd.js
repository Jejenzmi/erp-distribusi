const fs=require('fs');const L=m=>fs.appendFileSync('/tmp/pd.txt',m+'\n');fs.writeFileSync('/tmp/pd.txt','');
const deps=['body-parser','merge-descriptors','methods','debug','depd','http-errors','proxy-addr','qs','range-parser','setprototypeof','serve-static','type-is','vary','finalhandler','accepts','content-type','cookie','encodeurl','escape-html','etag','fresh','on-finished','parseurl','send','utils-merge'];
for(const d of deps){ L('-> '+d); try{require(d);L('   ok '+d);}catch(e){L('   ERR '+d+' '+e.message);} }
L('ALL DONE');
