import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {bindTouchControls} from '../dist/touch-controls.js';

class Surface extends EventTarget {
  dataset={}; captured=new Set(); classes=new Set(); hidden=false;
  classList={add:name=>this.classes.add(name),remove:name=>this.classes.delete(name)};
  setPointerCapture(id){this.captured.add(id);}
  hasPointerCapture(id){return this.captured.has(id);}
  releasePointerCapture(id){if(this.captured.delete(id))this.send('lostpointercapture',{pointerId:id});}
  send(type,props={}){
    const event=new Event(type,{cancelable:true});
    Object.assign(event,{pointerType:'touch',pointerId:1,button:0,clientX:100,clientY:100},props);
    this.dispatchEvent(event);return event;
  }
}
function setup(){
  const canvas=new Surface(),eventTarget=new Surface(),documentTarget=new Surface();
  const buttons=['forward','reverse','left','right','sprint'].map(action=>{const b=new Surface();b.dataset.input=action;return b;});
  const jumpButton=new Surface(),interactButton=new Surface(),inputs={},looks=[];
  let enabled=true,jumps=0,kicks=0;
  const game={setInput:(action,value)=>inputs[action]=value,look:(...delta)=>looks.push(delta),jump:()=>jumps++,interact:()=>kicks++};
  const controls=bindTouchControls({canvas,buttons,jumpButton,interactButton,getGame:()=>game,enabled:()=>enabled,eventTarget,documentTarget});
  return{canvas,buttons,jumpButton,interactButton,eventTarget,documentTarget,inputs,looks,controls,
    pause(){enabled=false;controls.reset();},resume(){enabled=true;},get jumps(){return jumps;},get kicks(){return kicks;}};
}

test('two thumbs can move and look independently, with run and action buttons',()=>{
  const s=setup();s.buttons[0].send('pointerdown',{pointerId:10});s.buttons[4].send('pointerdown',{pointerId:11});
  assert.equal(s.canvas.send('pointerdown',{pointerId:20}).defaultPrevented,true);
  s.canvas.send('pointermove',{pointerId:20,clientX:110,clientY:95});
  assert.deepEqual(s.looks,[[17,-8.5]]);assert.deepEqual(s.inputs,{forward:true,sprint:true});
  s.eventTarget.send('pointerup',{pointerId:10});
  s.canvas.send('pointermove',{pointerId:20,clientX:120,clientY:100});
  assert.deepEqual(s.looks.at(-1),[17,8.5],'lifting movement thumb does not end look gesture');
  s.buttons[0].send('pointerup',{pointerId:10});assert.equal(s.inputs.forward,false);
  s.jumpButton.send('pointerdown');s.interactButton.send('pointerdown');assert.equal(s.jumps,1);assert.equal(s.kicks,1);
  s.controls.destroy();
});

test('secondary canvas fingers cannot steal the look pointer and cancellation stops it',()=>{
  for(const end of ['pointerup','pointercancel','lostpointercapture']){
    const s=setup();s.canvas.send('pointerdown',{pointerId:20});
    s.canvas.send('pointerdown',{pointerId:21,clientX:400});s.canvas.send('pointermove',{pointerId:21,clientX:450});
    assert.equal(s.looks.length,0);
    (end==='lostpointercapture'?s.canvas:s.eventTarget).send(end,{pointerId:20});
    s.canvas.send('pointermove',{pointerId:20,clientX:200});assert.equal(s.looks.length,0,end);
    s.canvas.send('pointerdown',{pointerId:22,clientX:300});s.canvas.send('pointermove',{pointerId:22,clientX:310});
    assert.deepEqual(s.looks,[[17,0]],'fresh gesture has a fresh anchor');s.controls.destroy();
  }
});

test('direction holds release on cancellation or lost capture, including multiple pointers',()=>{
  for(const end of ['pointerup','pointercancel','lostpointercapture']){
    const s=setup(),button=s.buttons[1];
    button.send('pointerdown',{pointerId:1});button.send('pointerdown',{pointerId:2});
    button.send(end,{pointerId:1});assert.equal(s.inputs.backward,true);
    button.send(end,{pointerId:2});assert.equal(s.inputs.backward,false);assert.equal(button.classes.has('pressed'),false);
    s.controls.destroy();
  }
});

test('pause, blur, backgrounding and disposal clear held actions and look anchors',()=>{
  for(const end of ['pause','blur','hidden','destroy']){
    const s=setup();for(const button of s.buttons)button.send('pointerdown');s.canvas.send('pointerdown',{pointerId:20});
    if(end==='pause')s.pause();
    if(end==='blur')s.eventTarget.send('blur');
    if(end==='hidden'){s.documentTarget.hidden=true;s.documentTarget.send('visibilitychange');}
    if(end==='destroy')s.controls.destroy();
    assert.ok(Object.values(s.inputs).every(value=>value===false),end);
    assert.ok(s.buttons.every(b=>b.captured.size===0&&!b.classes.has('pressed')));
    s.canvas.send('pointermove',{pointerId:20,clientX:200});assert.equal(s.looks.length,0);
    if(end==='pause'||end==='destroy'){
      s.buttons[0].send('pointerdown');s.jumpButton.send('pointerdown');s.interactButton.send('pointerdown');
      assert.equal(s.inputs.forward,false);assert.equal(s.jumps,0);assert.equal(s.kicks,0);
    }
    s.controls.destroy();
  }
});

test('mouse gestures do not also enter touch look handling',()=>{
  const s=setup();s.canvas.send('pointerdown',{pointerType:'mouse'});s.canvas.send('pointermove',{pointerType:'mouse',clientX:200});
  assert.equal(s.looks.length,0);assert.equal(s.canvas.captured.size,0);s.controls.destroy();
});

test('actual game pointer handler leaves touch to the touch controller without requesting lock',()=>{
  const source=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
  const start=source.indexOf("  listen(canvas,'pointerdown',event=>{");
  const end=source.indexOf("  listen(window,'pointerup'",start);
  let listener,locks=0,captures=0;
  const canvas={requestPointerLock(){locks++;},setPointerCapture(){captures++;}};
  const bind=new Function('canvas','listen','paused','locked','dragging',source.slice(start,end));
  bind(canvas,(_target,_type,fn)=>listener=fn,false,false,false);
  listener({button:0,pointerType:'touch',pointerId:1});assert.equal(locks,0);assert.equal(captures,0);
  listener({button:0,pointerType:'mouse',pointerId:2});assert.equal(locks,1);assert.equal(captures,1);
});
