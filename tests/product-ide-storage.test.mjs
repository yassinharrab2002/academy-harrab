import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeWorkspaceFiles,ownIDEWorkspace,saveIDEWorkspace} from '../server/product/ide-storage.mjs';
import {renderLocalIDE,ideScript} from '../server/product/ide-ui.mjs';
test('workspace data rejects unsafe paths, duplicate names, NUL, oversized source and excessive file count',()=>{
 const ok=normalizeWorkspaceFiles([{name:'b.py',code:'pass'},{name:'a.py',code:'print(1)'}]);assert.deepEqual(ok.map(f=>f.name),['a.py','b.py']);
 for(const files of [[{name:'../x.py',code:''}],[{name:'a.py',code:'\0'}],[{name:'a.py',code:'é'.repeat(9000)}],[{name:'a.py',code:''},{name:'A.py',code:''}],Array.from({length:17},(_,i)=>({name:i+'a.py',code:''}))])assert.throws(()=>normalizeWorkspaceFiles(files));
 assert.throws(()=>normalizeWorkspaceFiles([{name:'x.py',code:'',uid:'foreign'}]));
});
test('storage never accepts arbitrary identity or a write outside an account-scoped transaction',async()=>{
 const ctx={actor:'a',admin:false,day:'2026-12-28',now:1798000000,active:false};
 await assert.rejects(saveIDEWorkspace({},ctx,{revision:0,files:[{name:'a.py',code:''}],uid:'b'}),/INVALID_WORKSPACE_REQUEST/);
 await assert.rejects(saveIDEWorkspace({},ctx,{revision:0,files:[{name:'a.py',code:''}]}),/ATOMIC_STORAGE_UNAVAILABLE/);
 await assert.rejects(ownIDEWorkspace({},ctx),/ATOMIC_STORAGE_UNAVAILABLE/);
});
test('autosave is explicitly enabled, denied plan remains disabled, history and study-lease gates exist',()=>{
 const locked=renderLocalIDE('en',false),enabled=renderLocalIDE('en',true);
 assert.match(locked,/data-can-save="false"/);assert.match(locked,/data-ide-cloud-enable disabled/);assert.match(enabled,/data-can-save="true"/);assert.match(enabled,/Disabled\. Enable to start a study session/);
 assert.match(ideScript,/window\.confirm/);assert.match(ideScript,/\/api\/time/);assert.match(ideScript,/\/api\/product\/ide-workspace/);assert.match(ideScript,/cloudValid/);assert.match(ideScript,/pauseCloud/);assert.match(ideScript,/current files|Local files retained/i);assert.doesNotMatch(ideScript,/localStorage|sessionStorage/);new Function(ideScript);
});
