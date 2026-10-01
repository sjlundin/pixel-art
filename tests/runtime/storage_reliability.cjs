const assert=require('node:assert/strict');
const load=require('../harness.cjs');
class FaultStorage extends Map {
  has(k){if(this.readFail===true||this.readFail===k)throw Error('SecurityError');return super.has(k);}
  set(k,v){if(this.writeFail===true||this.writeFail===k)throw Error('QuotaExceededError');return super.set(k,v);}
  delete(k){if(this.deleteFail)throw Error('SecurityError');return super.delete(k);}
  raw(k){return Map.prototype.get.call(this,k);}
}
const key=n=>'meadow_file_'+n;
const fixture=n=>JSON.stringify({acorns:n*100,book:{version:1},story:{morrel:true}});
(async()=>{
  // Each slot fails independently, remains usable across switches, then really reloads.
  for(let failed=1;failed<=3;failed++){
    const storage=new FaultStorage([1,2,3].map(n=>[key(n),fixture(n)]));
    const ms=await load({storage,start:false});
    ms.useFile(failed);storage.writeFail=key(failed);
    ms.META.acorns+=17;assert.equal(ms.save(),false);assert(ms.progressUnsaved());
    ms.META.acorns+=9;assert.equal(ms.save(),false);
    assert.equal(JSON.parse(storage.raw(key(failed))).acorns,failed*100);
    for(let n=1;n<=3;n++)if(n!==failed){ms.useFile(n);assert.equal(ms.META.acorns,n*100);assert(!ms.progressUnsaved());}
    ms.useFile(failed);assert.equal(ms.META.acorns,failed*100+26,'Latest memory snapshot survives file switching');
    ms.start('ward');ms.render();assert.equal(ms.els['save-status'].hidden,false);
    assert.match(ms.els['save-detail'].textContent,new RegExp('File '+failed));
    assert.equal(ms.progressText('UNLOCKED PERMANENTLY'),'UNLOCKED IN MEMORY');
    const drawn=[],oldDraw=ms.ctx.fillText;ms.ctx.fillText=s=>drawn.push(s);ms.G.state='pause';ms.render();
    assert(drawn.includes('RELOAD LOSES UNSAVED PROGRESS. KEEP THIS PAGE OPEN.'));
    assert(!drawn.includes('RELOAD: KEEP UNLOCKS; LOSE THIS UNBANKED EXPEDITION.'));
    ms.ctx.fillText=oldDraw;ms.G.state='play';
    storage.writeFail=false;ms.serviceStorage(5000);ms.render();
    assert(!ms.progressUnsaved());assert.equal(ms.els['save-status'].hidden,true);
    for(let n=1;n<=3;n++){
      const reloaded=await load({storage,start:false});reloaded.useFile(n);
      assert.equal(reloaded.META.acorns,n*100+(n===failed?26:0));
    }
  }
  // All files pending simultaneously, including last-file preference. No cross-slot writes.
  {
    const storage=new FaultStorage();const ms=await load({storage,start:false});storage.writeFail=true;
    for(let n=1;n<=3;n++){ms.useFile(n);ms.META.acorns=n*11;ms.save();}
    for(let n=1;n<=3;n++){ms.useFile(n);assert.equal(ms.META.acorns,n*11);}
    assert(ms.persistence.pending.size>=3);storage.writeFail=false;assert(ms.retryStorage());
    for(let n=1;n<=3;n++)assert.equal(JSON.parse(storage.raw(key(n))).acorns,n*11);
  }
  // Storage unavailable from the very first read: play without erasing hidden data.
  for(const existing of [false,true]){
    const storage=new FaultStorage(existing?[[key(1),fixture(7)]]:[]);storage.readFail=true;storage.writeFail=true;
    const ms=await load({storage});ms.META.acorns=42;assert.equal(ms.save(),false);
    ms.render();assert(!ms.els['save-status'].hidden);assert(ms.G);
    storage.readFail=false;storage.writeFail=false;ms.retryStorage();ms.render();
    if(existing){
      assert.equal(storage.raw(key(1)),fixture(7));assert(ms.persistence.conflicts.has(key(1)));
      assert.match(ms.els['save-detail'].textContent,/existing save is protected/);
      ms.META.acorns=99;assert.equal(ms.save(),false);assert.equal(storage.raw(key(1)),fixture(7));
      assert.equal(ms.deleteFile(1),false,'Temporary garden must not delete the hidden original');
      assert.equal(storage.raw(key(1)),fixture(7));
    }else {assert.equal(JSON.parse(storage.raw(key(1))).acorns,42);assert(!ms.progressUnsaved());}
  }
  // A transient read error after a successful load retains the cached garden.
  {
    const storage=new FaultStorage([[key(2),fixture(2)]]),ms=await load({storage,start:false});ms.useFile(2);
    storage.readFail=true;storage.writeFail=true;ms.useFile(2);assert.equal(ms.META.acorns,200);
    ms.META.acorns=210;ms.save();storage.readFail=false;storage.writeFail=false;assert(ms.retryStorage());
    assert.equal(JSON.parse(storage.raw(key(2))).acorns,210);
  }
  // Never erase the old single-file save until a durable copy exists.
  {
    const legacy=JSON.stringify({acorns:123,stages:{meadow:{clears:1}},hero:'violet'});
    const storage=new FaultStorage([['meadow_meta_v2',legacy]]);storage.writeFail=true;
    const ms=await load({storage});assert.equal(storage.raw('meadow_meta_v2'),legacy);
    assert.equal(ms.META.acorns,123);assert(ms.META.book.legacy);assert(ms.META.gatewayLegacy);
    ms.META.acorns=124;ms.save();storage.writeFail=false;assert(ms.retryStorage());
    assert.equal(storage.raw('meadow_meta_v2'),undefined);
    const reloaded=await load({storage});assert.equal(reloaded.META.acorns,124);
    assert.equal(reloaded.META.regions.meadow.clears,1);assert.equal(reloaded.META.hero,'violet');
    assert(reloaded.META.journey.legacy);
  }
  // Hidden legacy save also blocks an unknown temporary file 1 from overwriting it.
  {
    const legacy=fixture(8),storage=new FaultStorage([['meadow_meta_v2',legacy]]);
    storage.readFail=true;const ms=await load({storage});ms.META.acorns=1;ms.save();
    storage.readFail=false;ms.retryStorage();assert.equal(storage.raw('meadow_meta_v2'),legacy);
    assert.equal(storage.raw(key(1)),undefined);assert(ms.progressUnsaved());
  }
  // A failed legacy cleanup retains both copies; a later retry must not replace file 1.
  {
    const legacy=fixture(8),storage=new FaultStorage([['meadow_meta_v2',legacy]]);
    storage.readFail='meadow_meta_v2';const ms=await load({storage});
    assert.equal(storage.raw(key(1)),undefined,'Readable empty file 1 must still protect an unreadable legacy garden');
    storage.readFail=false;ms.retryStorage();assert.equal(storage.raw('meadow_meta_v2'),legacy);
    assert.equal(storage.raw(key(1)),undefined);assert(ms.progressUnsaved());
  }
  // An existing file 1 wins migration, even when legacy cleanup initially fails.
  {
    const legacy=fixture(4),storage=new FaultStorage([['meadow_meta_v2',legacy],[key(1),fixture(9)],[key(2),fixture(2)],[key(3),fixture(3)]]);
    storage.deleteFail=true;const ms=await load({storage,start:false});
    assert.equal(storage.raw('meadow_meta_v2'),legacy);assert.equal(storage.raw(key(1)),fixture(9));
    storage.deleteFail=false;assert(ms.retryStorage());assert.equal(storage.raw('meadow_meta_v2'),undefined);
    assert.equal(storage.raw(key(1)),fixture(9));assert.equal(storage.raw(key(2)),fixture(2));assert.equal(storage.raw(key(3)),fixture(3));
  }
  // Last-file preference failing cannot hide a later file-write failure or mix file data.
  {
    const storage=new FaultStorage([[key(1),fixture(1)]]),ms=await load({storage,start:false});
    storage.writeFail='meadow_file_last';ms.useFile(1);assert(!ms.progressUnsaved());
    ms.render();assert(!ms.els['save-status'].hidden);
    storage.writeFail=key(1);ms.META.acorns=101;assert.equal(ms.save(),false);
    ms.retryStorage();assert(ms.progressUnsaved());assert.equal(storage.raw('meadow_file_last'),'1');
    storage.writeFail=false;assert(ms.retryStorage());assert.equal(JSON.parse(storage.raw(key(1))).acorns,101);
  }
  // Failed delete preserves disk AND memory and is never silently retried later.
  {
    const storage=new FaultStorage([[key(3),fixture(3)]]),ms=await load({storage,start:false});ms.useFile(3);
    storage.deleteFail=true;assert.equal(ms.deleteFile(3),false);assert.equal(ms.file,3);
    assert.equal(ms.META.acorns,300);assert.equal(JSON.parse(storage.raw(key(3))).acorns,300);
    ms.fileSummary(3);assert.equal(ms.retryStorage(),false);ms.render();assert(!ms.els['save-status'].hidden);
    storage.deleteFail=false;ms.retryStorage();assert(storage.raw(key(3)));
    assert.equal(ms.deleteFile(3),true);assert.equal(ms.file,0);assert.equal(storage.raw(key(3)),undefined);
    ms.retryStorage();assert.equal(storage.raw(key(3)),undefined);
  }
  console.log('PASS: unavailable/read-only/quota storage, latest per-file pending snapshots, automatic recovery, reload of all three slots, legacy migration/hidden-save protection and explicit failed-delete retry.');
})().catch(e=>{console.error(e);process.exitCode=1;});
