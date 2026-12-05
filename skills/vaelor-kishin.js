const VAELOR_KISHIN_SKILLS=[
  {id:"vaelor-red-mantle-cleave",name:"Red Mantle Cleave",power:1500000,kind:"cleave",description:"Rips through the Red Mantle for 1,500,000 damage."},
  {id:"vaelor-ironfall",name:"Ironfall",power:2500000,kind:"ironfall",description:"Drops a colossal iron sigil for 2,500,000 damage."},
  {id:"vaelor-platebreaker",name:"Platebreaker",power:4000000,kind:"break",description:"Shatters the target beneath a 4,000,000-damage red shockwave."},
  {id:"vaelor-last-fortress",name:"Last Fortress",power:6500000,kind:"fortress",usesPerBattle:1,description:"Vaelor's once-per-battle execution deals 6,500,000 damage."}
];

window.YEN_SHOW_VAELOR_VFX=(message,kind="strike")=>{
  const overlay=document.createElement("div");
  overlay.className=`vaelor-vfx vaelor-${kind}`;
  overlay.innerHTML='<div class="vaelor-forge-glow"></div><img class="vaelor-portrait" src="assets/Vaelor.png" alt=""><div class="vaelor-slashes"><i></i><i></i><i></i></div><div class="vaelor-impact-flash"></div><div class="vaelor-embers"></div><strong></strong>';
  overlay.querySelector("strong").textContent=message;
  document.body.appendChild(overlay);
  window.setTimeout(()=>overlay.remove(),1700);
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
    await new Promise(resolve=>window.setTimeout(resolve,750));
    return {damage:skill.power,message:`${skill.name.toUpperCase()} // ${skill.power.toLocaleString()} DAMAGE.`};
  });
}
