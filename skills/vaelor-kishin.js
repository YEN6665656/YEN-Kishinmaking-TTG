const VAELOR_KISHIN_SKILLS=[
  {id:"vaelor-red-mantle-cleave",name:"Red Mantle Cleave",power:1500000,kind:"cleave",description:"A red-hot iron arc splits the target for 1,500,000 damage."},
  {id:"vaelor-ironfall",name:"Ironfall",power:2500000,kind:"ironfall",description:"A forge sigil drops from above for 2,500,000 damage."},
  {id:"vaelor-platebreaker",name:"Platebreaker",power:4000000,kind:"platebreaker",description:"A focused impact fractures the target for 4,000,000 damage."},
  {id:"vaelor-last-fortress",name:"Last Fortress",power:6500000,kind:"fortress",usesPerBattle:1,description:"Vaelor's once-per-battle execution deals 6,500,000 damage."}
];

window.YEN_SHOW_VAELOR_VFX=(message,kind="strike")=>{
  const effect=document.createElement("div");
  effect.className=`vaelor-vfx vaelor-${kind}`;
  effect.innerHTML='<div class="vaelor-forge-glow"></div><div class="vaelor-plate-rings"><i></i><i></i><i></i></div><div class="vaelor-anvil-flash"></div><div class="vaelor-forge-sparks"><i></i><i></i><i></i><i></i><i></i></div><strong></strong>';
  effect.querySelector("strong").textContent=message;
  document.body.appendChild(effect);
  window.setTimeout(()=>effect.remove(),1500);
  window.showFlash?.();
  window.shake?.();
};

for(const skill of VAELOR_KISHIN_SKILLS){
  window.YEN_REGISTER_SKILL({
    ...skill,rarity:"KISHIN // RED MANTLE",color:"#ff513f",enchanted:true,
    special:"helmet-kishin",imageId:`${skill.id}-image`,image:"assets/Vaelor.png",
    skillHandler:skill.id,shopVisible:false
  },async()=>{
    window.YEN_SHOW_VAELOR_VFX?.(`${skill.name.toUpperCase()} // ${skill.power.toLocaleString()} DAMAGE`,skill.kind);
    await new Promise(resolve=>window.setTimeout(resolve,700));
    return {damage:skill.power,message:`${skill.name.toUpperCase()} // ${skill.power.toLocaleString()} DAMAGE.`};
  });
}
