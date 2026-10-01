// A persistent status outside the canvas leaves every game control reachable.
const saveNotice=document.getElementById('save-status'),saveDetail=document.getElementById('save-detail');
const saveRetry=document.getElementById('save-retry');
let saveNoticeKey='';
function updateSaveNotice() {
  if(!saveNotice)return;
  const troubled=storageTrouble(),conflict=persistence.conflicts.size>0;
  const pending=[...persistence.pending.keys()].filter(k=>/^meadow_file_[123]$/.test(k)).map(k=>k.slice(-1));
  const protectedFiles=[...persistence.conflicts].map(k=>k.slice(-1)).join(', ');
  const detail=conflict?`File ${protectedFiles}: an existing save is protected. Reload to open it; temporary progress will be lost.`:
    `Keep this page open. ${pending.length?'File '+pending.join(', ')+': ':''}New progress is in memory only. Retrying automatically.`;
  const key=troubled+detail;
  if(key===saveNoticeKey)return;
  saveNoticeKey=key;saveNotice.hidden=!troubled;saveDetail.textContent=detail;
  fit();
}
if(saveRetry)saveRetry.addEventListener('click',()=>{retryStorage();updateSaveNotice();canvas.focus();});
// A status button uses native keyboard behavior; do not also activate the game below it.
if(saveRetry)saveRetry.addEventListener('keydown',e=>e.stopPropagation());
function serviceStorage(now) {
  if(storageTrouble()&&now>=persistence.nextRetry){persistence.nextRetry=now+5000;retryStorage();}
  updateSaveNotice();
}
