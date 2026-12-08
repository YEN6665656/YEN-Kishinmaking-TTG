const DRAVEN_KISHIN_SKILLS=[
  {id:"draven-crimson-edict",name:"Crimson Edict",power:280000000,kind:"edict",description:"A crimson seal detonates beneath the target for 280,000,000 damage."},
  {id:"draven-hound-of-the-inquisition",name:"Hound of the Inquisition",power:520000000,kind:"hound",description:"A spectral bloodhound tears through the target for 520,000,000 damage."},
  {id:"draven-endless-feast",name:"Endless Feast",power:350000000,kind:"feast",healPercent:.35,description:"Deals 350,000,000 damage and restores 35% of your maximum Soul HP."},
  {id:"draven-crimson-apocalypse",name:"Crimson Apocalypse",power:1500000000,kind:"apocalypse",usesPerBattle:1,description:"A once-per-battle blood moon delivers 1,500,000,000 damage."}
];

window.YEN_SHOW_DRAVEN_VFX=(message,kind="strike")=>{
  const effect=document.createElement("div");
  effect.className=`draven-vfx draven-${kind}`;
  effect.innerHTML='<div class="draven-blood-moon"></div><div class="draven-seal"></div><div class="draven-chain-lines"><i></i><i></i><i></i></div><div class="draven-ink-burst"></div><strong></strong>';
  effect.querySelector("strong").textContent=message;
  document.body.appendChild(effect);
  window.setTimeout(()=>effect.remove(),1600);
  window.showFlash?.();
  window.shake?.();
};

for(const skill of DRAVEN_KISHIN_SKILLS){
  window.YEN_REGISTER_SKILL({
    ...skill,rarity:"KISHIN // CRIMSON INQUISITOR",color:"#ff315c",enchanted:true,
    special:"helmet-kishin",imageId:`${skill.id}-image`,image:"assets/Draven Alucard.png",
    skillHandler:skill.id,shopVisible:false
  },async ctx=>{
    let healed=0;
    if(skill.healPercent){
      healed=Math.min(Math.max(0,ctx.playerMaxHP-ctx.playerHP),Math.round(ctx.playerMaxHP*skill.healPercent));
      ctx.playerHP+=healed;
      ctx.updateHP();
    }
    window.YEN_SHOW_DRAVEN_VFX?.(`${skill.name.toUpperCase()} // ${skill.power.toLocaleString()} DAMAGE`,skill.kind);
    await new Promise(resolve=>window.setTimeout(resolve,800));
    return {damage:skill.power,message:`${skill.name.toUpperCase()} // ${skill.power.toLocaleString()} DAMAGE.${healed?` ${healed.toLocaleString()} SOUL HP RESTORED.`:""}`};
  });
}
