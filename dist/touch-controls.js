// Touch movement and looking use independent pointer IDs so two thumbs can
// walk and turn together. Cancellation must never leave an input held down.
export function bindTouchControls({canvas,buttons,jumpButton,interactButton,getGame,enabled,eventTarget=window,documentTarget=document}) {
  const listeners=[],held=new Map();
  let lookPointer=null;
  const listen=(target,type,fn)=>{target.addEventListener(type,fn);listeners.push(()=>target.removeEventListener(type,fn));};
  const capture=(target,id)=>{try{target.setPointerCapture(id);}catch{/* A browser may cancel the gesture before capture. */}};
  const release=(target,id)=>{try{if(target.hasPointerCapture(id))target.releasePointerCapture(id);}catch{}};
  for(const button of buttons){
    const action=button.dataset.input==='reverse'?'backward':button.dataset.input;
    const pointers=new Set();held.set(button,{action,pointers});
    listen(button,'pointerdown',event=>{
      if(!enabled()||event.button!==0)return;
      event.preventDefault();pointers.add(event.pointerId);capture(button,event.pointerId);
      getGame()?.setInput(action,true);button.classList.add('pressed');
    });
    const stop=event=>{
      if(!pointers.delete(event.pointerId))return;
      release(button,event.pointerId);
      if(!pointers.size){getGame()?.setInput(action,false);button.classList.remove('pressed');}
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(button,type,stop);
  }
  for(const [button,action] of [[jumpButton,'jump'],[interactButton,'interact']])listen(button,'pointerdown',event=>{
    if(!enabled()||event.button!==0)return;
    event.preventDefault();getGame()?.[action]();
  });
  listen(canvas,'pointerdown',event=>{
    if(event.pointerType!=='touch'||!enabled()||lookPointer)return;
    event.preventDefault();lookPointer={id:event.pointerId,x:event.clientX,y:event.clientY};capture(canvas,event.pointerId);
  });
  listen(canvas,'pointermove',event=>{
    if(lookPointer?.id!==event.pointerId||!enabled())return;
    event.preventDefault();getGame()?.look((event.clientX-lookPointer.x)*1.7,(event.clientY-lookPointer.y)*1.7);
    lookPointer.x=event.clientX;lookPointer.y=event.clientY;
  });
  const stopLook=event=>{if(lookPointer?.id===event.pointerId){lookPointer=null;release(canvas,event.pointerId);}};
  for(const type of ['pointerup','pointercancel'])listen(eventTarget,type,stopLook);
  listen(canvas,'lostpointercapture',stopLook);
  function reset(){
    if(lookPointer){const id=lookPointer.id;lookPointer=null;release(canvas,id);}
    for(const [button,{action,pointers}] of held){
      const ids=[...pointers];pointers.clear();
      if(ids.length)getGame()?.setInput(action,false);
      button.classList.remove('pressed');for(const id of ids)release(button,id);
    }
  }
  listen(eventTarget,'blur',reset);
  listen(documentTarget,'visibilitychange',()=>{if(documentTarget.hidden)reset();});
  return {reset,destroy(){reset();for(const remove of listeners)remove();}};
}
