/* YEN! // CURSE-ENCHANTED MERCHANT SWORD */
window.YEN_REGISTER_SKILL({
  id:"morstum-anchor",
  name:"MORSTUM ANCHOR",
  rarity:"CURSE-ENCHANTED // DIVINE SWORD",
  color:"#b8d7e8",
  enchanted:true,
  curseEnchanted:true,
  sword:true,
  shopVisible:true,
  shopTop:true,
  offSale:true,
  ignoreAureliusCurse:true,
  vfxClass:"morstum-anchor-vfx",
  cost:0,
  power:1e36,
  description:"A curse-enchanted greatsword with a crushing heavy slash. Its strike overwhelms AURELIUS and ignores his curse."
}, async ctx => {
  const slash=document.createElement("div");
  slash.className="configured-skill-vfx morstum-anchor-vfx";
  slash.style.setProperty("--rarity","#b8d7e8");
  document.body.appendChild(slash);
  setTimeout(()=>slash.remove(),900);
  ctx.setMessage("MORSTUM ANCHOR // THE CURSED HEAVY SLASH BREAKS AURELIUS'S DEFENSE.");
  ctx.showFlash();
  ctx.shake();
  return {
    damage:1e36,
    message:"MORSTUM ANCHOR // AURELIUS'S CURSE IS OVERRIDDEN BY THE HEAVY SLASH."
  };
});
