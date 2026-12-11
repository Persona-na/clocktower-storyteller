// Read the new password from stdin so it is absent from shell history and process arguments.
const fs=require('node:fs');
const {DatabaseSync}=require('node:sqlite');
const {accountStore}=require('../accounts');
async function main(){
 const file=process.env.GAME_DB_FILE,name=process.argv[2];
 if(!file||!fs.existsSync(file)||!name)throw Error('需要已有的 GAME_DB_FILE 和说书人昵称，密码从标准输入读取');
 const db=new DatabaseSync(file);
 try{const accounts=accountStore(db),password=fs.readFileSync(0,'utf8').replace(/\r?\n$/,'');
 console.log(accounts.safe(await accounts.create(name,password,'host')).uid);}
 finally{db.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
