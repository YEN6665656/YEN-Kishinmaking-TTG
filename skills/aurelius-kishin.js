const AURELIUS_KISHIN_SKILLS=[
  {id:"aurelius-gilded-cataclysm",name:"Gilded Cataclysm",power:45000000000,kind:"halo",description:"A golden lotus detonation deals 45,000,000,000 damage."},
  {id:"aurelius-pale-tempest",name:"Pale Tempest",power:90000000000,kind:"tempest",description:"A storm of divine lightning deals 90,000,000,000 damage."},
  {id:"aurelius-sovereigns-decree",name:"Sovereign's Decree",power:180000000000,kind:"decree",description:"Rewrite the battlefield with 180,000,000,000 damage."},
  {id:"aurelius-nirvana-apocalypse",name:"Nirvana Apocalypse",power:350000000000,kind:"nirvana",usesPerBattle:1,description:"Aurelius's once-per-battle ultimate deals 350,000,000,000 damage."}
];

window.YEN_SHOW_AURELIUS_VFX=(message,kind="strike")=>{
  const overlay=document.createElement("div");
  overlay.className=`aurelius-vfx aurelius-${kind}`;
  overlay.innerHTML=`<div class="aurelius-sky"></div><div class="aurelius-wings"></div><div class="aurelius-halo"></div><img class="aurelius-portrait" src="assets/Aurelius.png" alt=""><div class="aurelius-petals">${Array.from({length:9},(_,index)=>`<i style="--angle:${index*40}deg"></i>`).join("")}</div><div class="aurelius-slashes"><i></i><i></i><i></i></div><div class="aurelius-lightning-flash"></div><strong></strong>`;
  overlay.querySelector("strong").textContent=message;
  document.body.appendChild(overlay);
  window.setTimeout(()=>overlay.remove(),2100);
  window.showFlash?.();
  window.shake?.();
};

for(const skill of AURELIUS_KISHIN_SKILLS){
  window.YEN_REGISTER_SKILL({
    ...skill,rarity:"KISHIN // STORM-LOTUS SERAPH",color:"#9ceaff",enchanted:true,
    special:"helmet-kishin",imageId:`${skill.id}-image`,image:"assets/Aurelius.png",
    skillHandler:skill.id,shopVisible:false
  },async()=>{
    window.YEN_SHOW_AURELIUS_VFX?.(`${skill.name.toUpperCase()} // ${skill.power.toLocaleString()} DAMAGE`,skill.kind);
    await new Promise(resolve=>window.setTimeout(resolve,950));
    return {damage:skill.power,message:`${skill.name.toUpperCase()} // ${skill.power.toLocaleString()} DIVINE DAMAGE.`};
  });
}
