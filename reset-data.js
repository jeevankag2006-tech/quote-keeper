// Stop the server before resetting the local database.
const fs=require('node:fs'),path=require('node:path');
const file=process.env.DB_PATH||path.join(__dirname,'data','quotes.sqlite');
for(const suffix of ['', '-wal','-shm','-journal'])fs.rmSync(file+suffix,{force:true});
console.log('Local quote database reset.');
