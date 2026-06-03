const fs=require('fs');const L=m=>fs.appendFileSync('/tmp/pe.txt',m+'\n');
fs.writeFileSync('/tmp/pe.txt','');
L('before express');
const e=require('express');
L('after express '+typeof e);
