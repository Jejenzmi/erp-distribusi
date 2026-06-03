const fs=require('fs');const L=m=>fs.appendFileSync('/tmp/pm.txt',m+'\n');fs.writeFileSync('/tmp/pm.txt','');
L('a');const ms=require('ms');L('ms ok '+ms(1000));
L('b');const d=require('debug');L('debug ok '+typeof d);
