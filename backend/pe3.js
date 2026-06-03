const fs=require('fs');const L=m=>fs.appendFileSync('/tmp/pe3.txt',m+'\n');fs.writeFileSync('/tmp/pe3.txt','');
L('before');require('express');L('AFTER express ok');
