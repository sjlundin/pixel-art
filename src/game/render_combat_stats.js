// Performance uses the shared 960x540 menu canvas. Render only reads the captured record.
function performanceButton(key,label,x,y,w,fn,selected=false,enabled=true,h=38) {
  uiSurface(x,y,w,h,selected);
  uiText(label,x+w/2,y+(h-14)/2,enabled?(selected?MENU_INK.gold:MENU_INK.body):MENU_INK.muted,14,'center');
  if(selected){menuCtx.fillStyle=MENU_INK.gold;menuCtx.fillRect(x+8,y+h-5,w-16,2);}
  menuHitRegions.push({key,performance:true,x,y,w,h,fn:()=>{if(enabled)fn();}});
}
function renderPerformance() {
  menuReady=true;menuHitRegions=[];
  menuCtx.clearRect(0,0,960,540);menuCtx.fillStyle='#131626';menuCtx.fillRect(0,0,960,540);
  uiSurface(12,12,936,516,false,true);
  const state=performancePanel,view=performanceView(),r=view.record;
  uiText('Performance',32,30,MENU_INK.gold,22);
  uiText('Combat paused',510,34,MENU_INK.muted,14);
  performanceButton('close','Back [Esc]',752,22,176,closePerformance);
  performanceButton('current','Current [1]',32,76,168,()=>performanceTab('current'),state.tab==='current');
  performanceButton('last','Last [2]',212,76,168,()=>performanceTab('last'),state.tab==='last');
  const region=state.scope==='all'?'All regions':REGION_DEFS[state.scope].name;
  performanceButton('scope',region+' [R]',396,76,532,performanceScope,false,!!r);
  performanceButton('build',state.view==='build'?'Sources [B]':'Build [B]',748,128,180,performanceBuild,state.view==='build',!!r);
  if(!r){
    uiText(state.tab==='current'?'No active expedition':'No last expedition',48,190,MENU_INK.gold,18);
    uiParagraph(state.tab==='current'?'Leave Maple Garden to begin collecting damage and utility. Your current counters start empty.':'Finish an expedition to inspect its results here. Last expedition lasts for this session only.',48,236,832,MENU_INK.body,16,26);
    uiParagraph('Last keeps one completed expedition. Changing files or reloading clears it.',48,372,832,MENU_INK.muted,14,24);
    return;
  }
  uiText(`${HEROES[r.build.hero].name} / mastery ${r.build.mastery} / ${performanceTime(view.seconds)} active`,32,137,MENU_INK.body,14);
  const where=state.scope==='all'?(REGION_DEFS[r.region].name):'Regional totals';
  uiText(`${where} / ${performanceNumber(view.damage)} damage / ${performanceNumber(view.kills)} kills`,32,170,MENU_INK.muted,14);
  if(state.view==='build')renderPerformanceBuild();
  else if(state.view==='detail')renderPerformanceDetail(view);
  else renderPerformanceSources(view);
}
function renderPerformanceSources(view) {
  const state=performancePanel,page=Math.floor(state.sel/PERFORMANCE_PAGE_SIZE),pages=Math.ceil(view.rows.length/PERFORMANCE_PAGE_SIZE);
  [['Source',48],['Damage',426],['Share',534],['Kills',626],['Owned',758],['Dmg/sec',908]].forEach(([name,x],i)=>uiText(name,x,204,MENU_INK.muted,12,i?'right':'left'));
  view.rows.slice(page*PERFORMANCE_PAGE_SIZE,(page+1)*PERFORMANCE_PAGE_SIZE).forEach((row,i)=>{
    const y=224+i*44,index=page*PERFORMANCE_PAGE_SIZE+i,selected=index===state.sel;
    uiSurface(32,y,896,42,selected);
    uiText((selected?'> ':'')+row.name,48,y+5,selected?MENU_INK.gold:MENU_INK.body,14);
    uiText(performanceSourceTag(row),48,y+25,MENU_INK.muted,10);
    const values=[row.damage,row.share==null?'-':row.share.toFixed(1)+'%',row.kills,performanceOwnedTime(row),row.rate];
    [426,534,626,758,908].forEach((x,j)=>uiText(typeof values[j]==='string'?values[j]:performanceNumber(values[j]),x,y+14,MENU_INK.body,14,'right'));
    menuHitRegions.push({key:'source:'+index,performance:true,x:32,y,w:896,h:42,fn:()=>{state.sel=index;state.view='detail';state.detailPage=0;}});
  });
  uiText('Damage/sec uses active time owned, including travel.',32,454,MENU_INK.muted,14);
  performanceButton('prev','<',32,484,48,()=>performancePage(-1),false,pages>1,32);
  uiText(`${page+1} / ${Math.max(1,pages)}`,104,494,MENU_INK.body,12);
  performanceButton('next','>',204,484,48,()=>performancePage(1),false,pages>1,32);
  uiText('Arrows: select   Enter: details',928,494,MENU_INK.muted,12,'right');
}
function renderPerformanceDetail(view) {
  const row=view.selected;if(!row)return;
  const state=performancePanel;
  uiSurface(32,200,428,276);uiSurface(476,200,452,276);
  uiText(row.name,48,216,MENU_INK.gold,16);
  uiText(performanceSourceTag(row),48,244,MENU_INK.muted,12);
  const values=[['Damage',Math.round(row.damage).toLocaleString('en-US')],['Share',row.share==null?'-':row.share.toFixed(1)+'%'],
    ['Kills',performanceNumber(row.kills)],['Time owned',performanceOwnedTime(row)],
    ['Damage / second',performanceNumber(row.rate)],['Acquired (run)',row.kind==='weapon'?performanceTime(row.acquiredAt):'-']];
  values.forEach(([label,value],i)=>{uiText(label,48,278+i*27,MENU_INK.body,14);uiText(value,444,278+i*27,MENU_INK.gold,14,'right');});
  uiText(row.kind==='weapon'?'Totals include earlier ranks.':row.kind==='hero'?'Hero effects counted separately.':'No ownership clock.',48,449,MENU_INK.muted,12);
  performanceButton('damage','Damage',492,212,198,()=>{state.detail='damage';state.detailPage=0;},state.detail==='damage',true,34);
  performanceButton('utility','Utility [U]',704,212,208,()=>{state.detail='utility';state.detailPage=0;},state.detail==='utility',true,34);
  const rows=performanceDetailRows(row),pages=Math.max(1,Math.ceil(rows.length/6)),page=state.detailPage%pages;
  rows.slice(page*6,page*6+6).forEach(([label,value],i)=>{
    uiText(label,492,264+i*26,MENU_INK.body,14);uiText(performanceNumber(value),912,264+i*26,MENU_INK.gold,14,'right');
  });
  if(!rows.length)uiText('No damage recorded.',492,272,MENU_INK.muted,14);
  if(pages>1)performanceButton('detailNext',`More ${page+1}/${pages} [N]`,668,434,244,()=>state.detailPage++,false,true,32);
  else uiText(state.detail==='utility'?'Actual events; no predicted benefit.':'Channels sum to source damage.',492,446,MENU_INK.muted,12);
  performanceButton('sources','Sources [Enter]',32,484,252,()=>{state.view='sources';},false,true,32);
  uiText('Up/down: source   U: damage / utility',928,494,MENU_INK.muted,12,'right');
}
function renderPerformanceBuild() {
  const names=['Weapons','Passives','Shrine','Preparation'];
  names.forEach((name,i)=>performanceButton('section:'+i,name,32+i*226,204,218,()=>{performancePanel.section=i;},performancePanel.section===i,true,36));
  const rows=performanceBuildRows();
  rows.forEach(([name,value],i)=>{
    const x=i<7?48:508,y=262+(i%7)*26;
    uiText(name,x,y,MENU_INK.body,14);uiText(value,x+396,y,MENU_INK.gold,14,'right');
  });
  if(!rows.length)uiText('None this expedition.',48,272,MENU_INK.muted,16);
  uiText('Build at snapshot; damage includes earlier ranks.',32,454,MENU_INK.muted,14);
  performanceButton('sources','Sources [Enter]',32,484,252,()=>{performancePanel.view='sources';},false,true,32);
  uiText('Left/right: category',928,494,MENU_INK.muted,12,'right');
}
