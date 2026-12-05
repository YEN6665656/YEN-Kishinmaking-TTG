const DRAVEN_KISHIN_SKILLS=[
  {id:"draven-crimson-edict",name:"Crimson Edict",power:280000000,kind:"edict",description:"A blood-red seal crushes the target for 280,000,000 damage."},
  {id:"draven-hound-of-the-inquisition",name:"Hound of the Inquisition",power:520000000,kind:"hound",description:"A spectral hound tears through the target for 520,000,000 damage."},
  {id:"draven-endless-feast",name:"Endless Feast",power:350000000,kind:"feast",healPercent:.35,description:"Deals 350,000,000 damage and restores 35% of your maximum Soul HP."},
  {id:"draven-crimson-apocalypse",name:"Crimson Apocalypse",power:1500000000,kind:"apocalypse",usesPerBattle:1,description:"Draven's once-per-battle blood moon deals 1,500,000,000 damage."}
];

window.YEN_SHOW_DRAVEN_VFX=(message,kind="strike")=>{
  const overlay=document.createElement("div");
  overlay.className=`draven-vfx draven-${kind}`;
  overlay.innerHTML='<div class="draven-bloodfall"></div><div class="draven-aura"></div><img class="draven-portrait" src="assets/Draven Alucard.png" alt=""><div class="draven-slashes"><i></i><i></i><i></i><i></i></div><div class="draven-chain"></div><strong></strong>';
  overlay.querySelector("strong").textContent=message;
  document.body.appendChild(overlay);
  window.setTimeout(()=>overlay.remove(),1800);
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
      healed=Math.min(ctx.playerMaxHP-ctx.playerHP,Math.round(ctx.playerMaxHP*skill.healPercent));
      ctx.playerHP+=healed;
      ctx.updateHP();
    }
    window.YEN_SHOW_DRAVEN_VFX?.(`${skill.name.toUpperCase()} // ${skill.power.toLocaleString()} DAMAGE`,skill.kind);
    await new Promise(resolve=>window.setTimeout(resolve,800));
    return {
      damage:skill.power,
      message:`${skill.name.toUpperCase()} // ${skill.power.toLocaleString()} DAMAGE.${healed?` ${healed.toLocaleString()} SOUL HP RESTORED.`:""}`
    };
  });
}
