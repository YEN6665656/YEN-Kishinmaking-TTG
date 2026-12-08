const AURELIUS_KISHIN_SKILLS=[
  {id:"aurelius-gilded-cataclysm",name:"Gilded Cataclysm",power:45000000000,kind:"cataclysm",description:"A red-black lotus breach detonates for 45,000,000,000 damage."},
  {id:"aurelius-pale-tempest",name:"Pale Tempest",power:90000000000,kind:"tempest",description:"Neon lightning tears the arena for 90,000,000,000 damage."},
  {id:"aurelius-sovereigns-decree",name:"Sovereign's Decree",power:180000000000,kind:"decree",description:"A reality-splitting decree deals 180,000,000,000 damage."},
  {id:"aurelius-nirvana-apocalypse",name:"Nirvana Apocalypse",power:350000000000,kind:"nirvana",usesPerBattle:1,description:"A once-per-battle red-neon lotus collapse deals 350,000,000,000 damage."}
];

window.YEN_SHOW_AURELIUS_VFX=(message,kind="strike")=>{
  const effect=document.createElement("div");
  effect.className=`aurelius-vfx aurelius-${kind}`;
  effect.innerHTML='<div class="aurelius-neon-grid"></div><div class="aurelius-singularity"></div><div class="aurelius-lotus-rings"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="aurelius-scanlines"></div><strong></strong>';
  effect.querySelector("strong").textContent=message;
  document.body.appendChild(effect);
  window.setTimeout(()=>effect.remove(),1900);
  window.showFlash?.();
  window.shake?.();
};

for(const skill of AURELIUS_KISHIN_SKILLS){
  window.YEN_REGISTER_SKILL({
    ...skill,rarity:"KISHIN // STORM-LOTUS SERAPH",color:"#ff2858",enchanted:true,
    special:"helmet-kishin",imageId:`${skill.id}-image`,image:"assets/Aurelius.png",
    skillHandler:skill.id,shopVisible:false
  },async()=>{
    window.YEN_SHOW_AURELIUS_VFX?.(`${skill.name.toUpperCase()} // ${skill.power.toLocaleString()} DAMAGE`,skill.kind);
    await new Promise(resolve=>window.setTimeout(resolve,950));
    return {damage:skill.power,message:`${skill.name.toUpperCase()} // ${skill.power.toLocaleString()} DIVINE DAMAGE.`};
  });
}
