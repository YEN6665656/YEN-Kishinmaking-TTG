window.YEN_BOSSES=window.YEN_BOSSES||{};
window.YEN_BOSSES.vaelor={
  id:"vaelor",
  name:"VAELOR",
  stars:5000000,
  title:"WARDEN OF THE RED MANTLE // THE IRON WALL",
  battleTitle:"FIVE LAYERS OF ANCIENT STEEL",
  maxHP:5000000,
  shield:5000000,
  initialShield:5000000,
  playerMaxHP:180000,
  reward:25000000,
  cardImage:"assets/Vaelor.png",
  idle:"assets/Vaelor.png",
  fight:"assets/Vaelor.png",
  music:"assets/",
  battleBackground:"assets/VVF.gif",
  intro:["... (Five layers of ancient steel lock into place. The ground fractures beneath his boots.)"],
  readyMessage:"... (Five layers of ancient steel lock into place. The ground fractures beneath his boots.)",
  playerAttacks:[
    ["SLASH",9000,21000,["Your blade rings against Vaelor's armor.","The Red Mantle barely shifts."]],
    ["LAST WORD",12000,20000,["Your final word cracks across the iron plates.","A thin red fracture glows, then fades."]]
  ],
  attacks:{
    ironFist:{name:"IRON FIST",damage:[18000,26000],vfx:"slam"},
    mantleCrash:{name:"MANTLE CRASH",damage:[22000,32000],vfx:"cleave"},
    redJudgment:{name:"RED JUDGMENT",damage:[28000,38000],vfx:"shatter"}
  },
  hooks:{
    createState(){return {plateHP:1000000,platesBroken:0,damageMultiplier:1};},
    applyIncomingDamage(ctx,damage){
      if(ctx.bossShield>0){
        const absorbed=Math.min(ctx.bossShield,ctx.state.plateHP,damage);
        ctx.bossShield-=absorbed;
        ctx.state.plateHP-=absorbed;
        if(ctx.state.plateHP<=0){
          ctx.state.platesBroken++;
          ctx.state.damageMultiplier=1+.35*ctx.state.platesBroken;
          ctx.state.plateHP=ctx.bossShield>0?1000000:0;
          window.YEN_GAUNTLET_SOUL_DAMAGE_MULTIPLIER=Math.max(
            Number(window.YEN_GAUNTLET_SOUL_DAMAGE_MULTIPLIER)||1,
            1+.1*ctx.state.platesBroken
          );
          window.YEN_SHOW_VAELOR_VFX?.(`IRONCLAD PLATE ${ctx.state.platesBroken}/5 // SHATTERED`,"break");
          ctx.setStatus(`MANTLE SHATTERED // VAELOR DAMAGE +${ctx.state.platesBroken*35}%`);
          ctx.setMessage(`PLATE ${ctx.state.platesBroken}/5 SHATTERS. VAELOR'S DAMAGE RISES BY 35%, AND YOUR SOUL IS CRACKED.`);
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
      const moves=Object.values(ctx.boss.attacks);
      const move=ctx.pick(moves);
      const damage=Math.round(ctx.randomInt(...move.damage)*ctx.state.damageMultiplier*ctx.gauntletSoulDamageMultiplier);
      const dealt=Math.min(ctx.playerHP,damage);
      window.YEN_SHOW_VAELOR_VFX?.(move.name,move.vfx);
      ctx.setMessage(`VAELOR // ${move.name} // YOUR SOUL TAKES ${ctx.fmt(dealt)} DAMAGE.`);
      ctx.showFlash();
      ctx.shake();
      ctx.damagePlayer(dealt);
      ctx.updateHP();
      await ctx.wait(700);
      if(ctx.playerHP<=0)ctx.lose();
    }
  }
};
