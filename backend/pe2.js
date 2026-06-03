const fs=require('fs');const L=m=>fs.appendFileSync('/tmp/pe2.txt',m+' @'+Date.now()+'\n');fs.writeFileSync('/tmp/pe2.txt','');
L('before');const e=require('express');L('after '+typeof e);
