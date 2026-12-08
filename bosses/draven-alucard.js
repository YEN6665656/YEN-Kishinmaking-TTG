window.YEN_BOSSES=window.YEN_BOSSES||{};
window.YEN_BOSSES.dravenAlucard={
  id:"draven-alucard",
  requiresDefeat:"vaelor",
  name:"DRAVEN ALUCARD",
  stars:750000000,
  title:"THE CRIMSON INQUISITOR // MARATHON NIGHTMARE",
  battleTitle:"AN ETERNITY OF BLEEDING OUT",
  maxHP:750000000,
  shield:150000000,
  playerMaxHP:180000,
  reward:2500000000,
  cardImage:"assets/Draven Alucard.png",
  idle:"assets/Draven Alucard.png",
  fight:"assets/Draven Alucard.png",
  music:"assets/korthas-theme.mp3",
  battleBackground:"assets/VVF.gif",
  intro:['"You broke my hound\'s armor? Cute. Now let\'s see how you handle an eternity of bleeding out."'],
  readyMessage:'"You broke my hound\'s armor? Cute. Now let\'s see how you handle an eternity of bleeding out."',
  playerAttacks:[
    ["SLASH",9000,21000,["Your blade cuts through the crimson haze.","Draven smiles as the wound closes."]],
    ["LAST WORD",12000,20000,["Your final word strikes the Inquisitor.","The blood-sealed barrier ripples."]]
  ],
  attacks:[
    {name:"CRIMSON LASH",damage:[18000,26000],vfx:"lash"},
    {name:"INQUISITOR'S KISS",damage:[22000,30000],vfx:"kiss"},
    {name:"BLOOD SENTENCE",damage:[28000,36000],vfx:"sentence"}
  ],
  hooks:{
    createState(){return {turn:0,barriersBroken:0,barrierHP:50000000,comboMultiplier:1,sealedAttackKeys:new Set(),sealTurns:0,stolenAttacks:0,pendingSealedAttack:false,hemorrhageTurns:0};},
    modifyPlayerDamage(ctx,damage,attack){
      if(ctx.state.sealedAttackKeys.has(attack.key)){
        ctx.state.pendingSealedAttack=true;
        ctx.state.pendingSealedKey=attack.key;
        return 0;
      }
      return Math.round(damage*ctx.state.comboMultiplier);
    },
    applyIncomingDamage(ctx,damage){
      if(ctx.state.pendingSealedAttack){
        ctx.state.pendingSealedAttack=false;
        ctx.damagePlayer(15000);
        ctx.state.sealedAttackKeys.delete(ctx.state.pendingSealedKey);
        ctx.setAttackSealed(ctx.state.pendingSealedKey,false);
        ctx.state.pendingSealedKey=null;
        ctx.setMessage("BLOOD CHAINS // THE SEALED CARD DEALS 0 DAMAGE AND DRAINS 15,000 SOUL HP.");
        window.YEN_SHOW_DRAVEN_VFX?.("CARD HIJACK // BLOOD-SEALED","chains");
        ctx.updateHP();
        if(ctx.playerHP<=0)ctx.lose();
        return true;
      }
      if(ctx.state.barriersBroken<3){
        const absorbed=Math.min(ctx.state.barrierHP,damage);
        ctx.state.barrierHP-=absorbed;
        ctx.bossShield=Math.max(0,ctx.bossShield-absorbed);
        if(ctx.state.barrierHP<=0){
          ctx.state.barriersBroken++;
          ctx.state.barrierHP=ctx.state.barriersBroken<3?50000000:0;
          ctx.state.comboMultiplier=1;
          ctx.state.stolenAttacks=5;
          window.YEN_SHOW_DRAVEN_VFX?.(`BLOOD BARRIER ${ctx.state.barriersBroken}/3 // SHATTERED`,"barrier");
          ctx.setMessage(`BLOOD BARRIER ${ctx.state.barriersBroken}/3 BREAKS. YOUR COMBO RESETS TO 1X. DRAVEN STEALS FIVE ATTACKS.`);
        }
      }else{
        ctx.bossHP=Math.max(0,ctx.bossHP-damage);
      }
      ctx.updateHP();
      return true;
    },
    async afterPlayerHit(ctx){
      if(ctx.lastPlayerDamage>0)ctx.state.comboMultiplier=Math.min(5,ctx.state.comboMultiplier+.25);
      ctx.updateHP();
    },
    async bossTurn(ctx){
      const strikes=Math.max(1,ctx.state.stolenAttacks||1);
      ctx.state.stolenAttacks=0;
      for(let index=0;index<strikes;index++){
        if(ctx.playerHP<=0||ctx.bossHP<=0)return;
        ctx.state.turn++;
        if(ctx.state.turn%2===0)this.sealCards(ctx);
        await this.attack(ctx);
        if(ctx.state.sealTurns>0&&--ctx.state.sealTurns===0)this.clearSeals(ctx);
      }
      if(ctx.playerHP<=0)ctx.lose();
    },
    sealCards(ctx){
      if(ctx.state.sealedAttackKeys.size)return;
      const available=ctx.getPlayerAttackButtons().filter(button=>!button.classList.contains("blood-sealed"));
      for(const button of available.sort(()=>Math.random()-.5).slice(0,3)){
        const key=button.dataset.attackKey;
        ctx.state.sealedAttackKeys.add(key);
        ctx.setAttackSealed(key,true);
      }
      if(ctx.state.sealedAttackKeys.size){
        ctx.state.sealTurns=3;
        ctx.setMessage("CARD HIJACK // THREE ATTACKS ARE CHAINED IN BLOOD. USING ONE WILL COST 15,000 SOUL HP.");
        window.YEN_SHOW_DRAVEN_VFX?.("CARD HIJACK // THREE CARDS SEALED","chains");
      }
    },
    clearSeals(ctx){
      for(const key of ctx.state.sealedAttackKeys)ctx.setAttackSealed(key,false);
      ctx.state.sealedAttackKeys.clear();
    },
    async attack(ctx){
      const move=ctx.pick(ctx.boss.attacks);
      const damage=ctx.randomInt(...move.damage);
      const dealt=Math.min(ctx.playerHP,Math.round(damage*ctx.gauntletSoulDamageMultiplier));
      window.YEN_SHOW_DRAVEN_VFX?.(move.name,move.vfx);
      ctx.damagePlayer(damage);
      let healing=Math.round(dealt*5);
      if(ctx.state.hemorrhageTurns>0)healing+=15000000;
      ctx.bossHP=Math.min(ctx.boss.maxHP,ctx.bossHP+healing);
      ctx.state.hemorrhageTurns=2;
      ctx.updateHP();
      ctx.setMessage(`DRAVEN // ${move.name} // ${ctx.fmt(dealt)} DAMAGE. ENDLESS FEAST RESTORES ${ctx.fmt(healing)} HP.`);
      await ctx.wait(450);
      if(ctx.playerHP<=0)ctx.lose();
    },
    cleanup(ctx){this.clearSeals(ctx);}
  }
};
