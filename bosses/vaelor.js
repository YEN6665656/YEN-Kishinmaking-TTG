window.YEN_BOSSES=window.YEN_BOSSES||{};
window.YEN_BOSSES.vaelor={
  id:"vaelor",
  name:"VAELOR",
  stars:5000000,
  title:"WARDEN OF THE RED MANTLE // THE IRON WALL",
  battleTitle:"FIVE LAYERS OF ANCIENT STEEL",
  maxHP:5000000,
  shield:5000000,
  playerMaxHP:180000,
  reward:25000000,
  cardImage:"assets/Vaelor.png",
  idle:"assets/Vaelor.png",
  fight:"assets/Vaelor.png",
  music:"assets/korthas-theme.mp3",
  battleBackground:"assets/VVF.gif",
  intro:["... (Five layers of ancient steel lock into place. The ground fractures beneath his boots.)"],
  readyMessage:"... (Five layers of ancient steel lock into place. The ground fractures beneath his boots.)",
  playerAttacks:[
    ["SLASH",9000,21000,["Your blade rings against Vaelor's armor.","The Red Mantle barely shifts."]],
    ["LAST WORD",12000,20000,["Your final word cracks across the iron plates.","A thin red fracture glows, then fades."]]
  ],
  attacks:[
    {name:"IRON FIST",damage:[18000,26000],vfx:"fist"},
    {name:"MANTLE CRASH",damage:[22000,32000],vfx:"crash"},
    {name:"RED JUDGMENT",damage:[28000,38000],vfx:"judgment"}
  ],
  hooks:{
    createState(){return {plateHP:1000000,platesBroken:0,damageMultiplier:1};},
    applyIncomingDamage(ctx,damage){
      if(ctx.state.platesBroken<5){
        const absorbed=Math.min(ctx.state.plateHP,damage);
        ctx.state.plateHP-=absorbed;
        ctx.bossShield=Math.max(0,ctx.bossShield-absorbed);
        if(ctx.state.plateHP<=0){
          ctx.state.platesBroken++;
          ctx.state.damageMultiplier=1+.35*ctx.state.platesBroken;
          ctx.state.plateHP=ctx.state.platesBroken<5?1000000:0;
          const crackedMultiplier=1+.1*ctx.state.platesBroken;
          ctx.account.gauntletSoulDamageMultiplier=Math.max(Number(ctx.account.gauntletSoulDamageMultiplier)||1,crackedMultiplier);
          ctx.savePersistent("gauntlet-damage",ctx.account.gauntletSoulDamageMultiplier);
          window.YEN_SHOW_VAELOR_VFX?.(`IRONCLAD PLATE ${ctx.state.platesBroken}/5 // SHATTERED`,"plate");
          ctx.setStatus(`MANTLE SHATTERED // VAELOR DAMAGE +${ctx.state.platesBroken*35}%`);
          ctx.setMessage(`PLATE ${ctx.state.platesBroken}/5 SHATTERS. VAELOR'S DAMAGE RISES BY 35%, AND YOUR SOUL DEFENSES CRACK.`);
        }else{
          ctx.setMessage(`IRONCLAD MANTLE // ${5-ctx.state.platesBroken} PLATE${ctx.state.platesBroken===4?"":"S"} REMAIN.`);
        }
      }else{
        ctx.bossHP=Math.max(0,ctx.bossHP-damage);
      }
      ctx.updateHP();
      return true;
    },
    async bossTurn(ctx){
      const move=ctx.pick(ctx.boss.attacks);
      const damage=Math.round(ctx.randomInt(...move.damage)*ctx.state.damageMultiplier);
      window.YEN_SHOW_VAELOR_VFX?.(move.name,move.vfx);
      ctx.setMessage(`VAELOR // ${move.name} // YOUR SOUL TAKES ${ctx.fmt(Math.min(ctx.playerHP,damage*ctx.gauntletSoulDamageMultiplier))} DAMAGE.`);
      ctx.damagePlayer(damage);
      ctx.updateHP();
      await ctx.wait(700);
      if(ctx.playerHP<=0)ctx.lose();
    }
  }
};
