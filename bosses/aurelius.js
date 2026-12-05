window.YEN_BOSSES=window.YEN_BOSSES||{};
window.YEN_BOSSES.aurelius={
  id:"aurelius",
  requiresDefeat:"draven-alucard",
  name:"AURELIUS",
  stars:999999999999,
  title:"THE STORM-LOTUS SERAPH // THE TRUE ENDGAMEE BOSS /// UNFAIR FINALITY",
  battleTitle:"MORTALS WERE NEVER MEANT TO LOOK UPON THE SUN",
  maxHP:999999999999,
  shield:325000000000,
  initialShield:225000000000,
  playerMaxHP:180000,
  reward:999999999999,
  cardImage:"assets/Aurelius.png",
  idle:"assets/Aurelius.png",
  fight:"assets/Aurelius.png",
  music:"assets/",
  battleBackground:"assets/VVF.gif",
  battleClass:"aurelius-battle",
  intro:['"Mortals were never meant to look upon the sun. Your Soul will turn to ash before you even reach my second form."'],
  readyMessage:'"Mortals were never meant to look upon the sun. Your Soul will turn to ash before you even reach my second form."',
  playerAttacks:[
    ["SLASH",9000,21000,["Your blade meets a wall of golden light.","A lotus petal fractures in the storm."]],
    ["LAST WORD",12000,20000,["Your final word tears through the pale tempest.","The Seraph rewrites the impact."]],
    ["No_Saki",18000,26000,["No_Saki cuts across the divine decree.","A silver mark flashes beneath Aurelius."]]
  ],
  attacks:{
    paleTempest:{name:"PALE TEMPEST",damage:[36000,46000]},
    seraphicDecree:{name:"SOVEREIGN'S DECREE",damage:[42000,52000]},
    lotusJudgment:{name:"LOTUS JUDGMENT",damage:[48000,58000]}
  },
  hooks:{
    ignoresBossTurnSkip(ctx){return ctx.state.stage===4;},
    createState(){return {
      stage:1,petals:9,petalHP:25000000000,attackTax:true,
      attacksRemaining:null,scrambleTurns:0,scrambledNames:[],
      paralyzeMiss:false,healingDisabled:false,lastStand:false,
      divinitySuppressed:false
    };},
    async onStart(ctx){
      ctx.state.attacksRemaining=ctx.getAttackButtons().length;
      ctx.setStatus("STAGE 1 // THE GILDED HALO // 9 CELESTIAL PETALS");
      ctx.updateHP();
      window.YEN_SHOW_AURELIUS_VFX?.("THE GILDED HALO // 9 PETALS ASCEND","halo");
      await ctx.wait(700);
    },
    beforePlayerAttack(ctx){
      if(ctx.state.attacksRemaining<=0){
        ctx.setMessage("STATIC TAX // NO ATTACKS REMAINING.");
        return true;
      }
      ctx.state.attacksRemaining=Math.max(0,ctx.state.attacksRemaining-3);
      ctx.state.paralyzeMiss=ctx.state.stage>=3&&Math.random()<.3;
      ctx.updateHP();
      ctx.setMessage("STATIC TAX // THIS CARD COSTS 3 ATTACKS REMAINING.");
      window.YEN_SHOW_AURELIUS_VFX?.("STATIC TAX // 3 ATTACKS REMAINING","tax");
      return false;
    },
    modifyPlayerDamage(ctx,damage){
      if(ctx.state.paralyzeMiss){
        ctx.state.paralyzeMiss=false;
        ctx.setMessage("PARALYZE // YOUR ATTACK MISSES COMPLETELY.");
        window.YEN_SHOW_AURELIUS_VFX?.("PARALYZE // ATTACK ERASED","paralyze");
        return 0;
      }
      return damage;
    },
    applyIncomingDamage(ctx,damage){
      let coreDamage=damage;
      if(ctx.state.petals>0){
        const absorbed=Math.min(ctx.state.petalHP,damage);
        ctx.state.petalHP-=absorbed;
        ctx.bossShield=Math.max(0,ctx.bossShield-absorbed);
        coreDamage=Math.round(damage*.01);
        if(ctx.state.petalHP<=0){
          ctx.state.petals--;
          ctx.state.petalHP=ctx.state.petals>0?25000000000:0;
          window.YEN_SHOW_AURELIUS_VFX?.(`CELESTIAL PETAL SHATTERED // ${ctx.state.petals} REMAIN`,"petal");
          ctx.setMessage(`CELESTIAL LOTUS PETAL SHATTERED // ${ctx.state.petals} PETAL${ctx.state.petals===1?"":"S"} REMAIN. AURELIUS STILL TAKES 99% LESS DAMAGE.`);
        }
      }
      if(coreDamage>=ctx.bossHP&&!ctx.state.lastStand){
        ctx.bossHP=1;
        ctx.state.lastStand=true;
        ctx.setStatus("FALSE DEATH // JUDGMENT OF THE PALE LOTUS");
        ctx.setMessage("FALSE DEATH // AURELIUS FREEZES AT 1 HP. THE PALE LOTUS BEGINS ITS FINAL JUDGMENT.");
        window.YEN_SHOW_AURELIUS_VFX?.("FALSE DEATH // ONE LAST TURN","last-stand");
      }else if(!ctx.state.lastStand){
        ctx.bossHP=Math.max(0,ctx.bossHP-coreDamage);
      }else if(coreDamage>0){
        ctx.bossHP=0;
      }
      ctx.updateHP();
      return true;
    },
    async afterPlayerHit(ctx,attack){
      const tempestActive=ctx.state.stage===2;
      this.advanceStage(ctx);
      if(tempestActive&&ctx.lastPlayerDamage>10000000000){
        this.scrambleCards(ctx);
      }
      const requiredRarityCards=new Set(["trident-of-co-op","deathsringer","auralis-nyxara"]);
      if(ctx.state.stage===5&&requiredRarityCards.has(String(attack?.source?.id||""))){
        ctx.state.divinitySuppressed=true;
        ctx.setMessage("DIVINITY SUPPRESSED // AURELIUS CANNOT REGENERATE THIS TURN.");
        window.YEN_SHOW_AURELIUS_VFX?.("DIVINITY SUPPRESSED","suppressed");
      }
    },
    advanceStage(ctx){
      const thresholds=[null,.8,.6,.4,.2];
      while(ctx.state.stage<5&&ctx.bossHP/ctx.boss.maxHP<=thresholds[ctx.state.stage]){
        ctx.state.stage++;
        const names=[
          "",
          "THE GILDED HALO",
          "PALE TEMPEST",
          "SOVEREIGN'S DECREE",
          "DORMANT POWER AWAKENED",
          "NIRVANA APOCALYPSE"
        ];
        ctx.setPhase(`STAGE ${ctx.state.stage} // ${names[ctx.state.stage]}`);
        if(ctx.state.stage===2){
          ctx.setStatus("STAGE 2 // PALE TEMPEST // CARD NAMES SCRAMBLE");
          window.YEN_SHOW_AURELIUS_VFX?.("PALE TEMPEST // THE WINGS UNFURL","tempest");
        }else if(ctx.state.stage===3){
          ctx.state.petals+=4;
          ctx.state.petalHP=25000000000;
          ctx.bossShield=Math.min(ctx.boss.shield,ctx.bossShield+100000000000);
          ctx.setStatus("STAGE 3 // SOVEREIGN'S DECREE // 4 PETALS REGROWN");
          this.deleteLowTierCards(ctx);
          window.YEN_SHOW_AURELIUS_VFX?.("RULE REWRITE // 4 PETALS REGROWN","decree");
        }else if(ctx.state.stage===4){
          ctx.playerMaxHP=Math.floor(ctx.playerMaxHP/2);
          ctx.playerHP=Math.min(ctx.playerHP,ctx.playerMaxHP);
          ctx.state.healingDisabled=true;
          ctx.buildAttackButtons();
          ctx.setStatus("STAGE 4 // SOUL CRUSH // HEALING SEALED");
          window.YEN_SHOW_AURELIUS_VFX?.("SOUL CRUSH // MAXIMUM SOUL HP HALVED","crush");
        }else if(ctx.state.stage===5){
          ctx.setStatus("STAGE 5 // NIRVANA APOCALYPSE // DIVINITY REGENERATES");
          window.YEN_SHOW_AURELIUS_VFX?.("NIRVANA APOCALYPSE // TRUE SERAPH FORM","nirvana");
        }
        ctx.setMessage(`AURELIUS // STAGE ${ctx.state.stage}: ${names[ctx.state.stage]}.`);
      }
      ctx.updateHP();
    },
    scrambleCards(ctx){
      if(ctx.state.scrambleTurns>0)return;
      const buttons=ctx.getAttackButtons();
      const shuffled=buttons.slice().sort(()=>Math.random()-.5);
      const selected=shuffled.slice(0,Math.ceil(buttons.length/2));
      ctx.state.scrambledNames=selected.map((button,index)=>{
        const label=button.querySelector(".attack-button-label")||button;
        const original=label.textContent;
        label.textContent=`UNKNOWN SIGIL ${String(index+1).padStart(2,"0")}`;
        button.classList.add("aurelius-scrambled");
        return {button,label,original};
      });
      ctx.state.scrambleTurns=3;
      window.YEN_SHOW_AURELIUS_VFX?.("HEAVENLY RETRIBUTION // HALF YOUR DECK BLINDED","scramble");
    },
    restoreScrambledCards(ctx){
      for(const entry of ctx.state.scrambledNames){
        if(entry.label.isConnected)entry.label.textContent=entry.original;
        entry.button.classList.remove("aurelius-scrambled");
      }
      ctx.state.scrambledNames=[];
      ctx.state.scrambleTurns=0;
    },
    deleteLowTierCards(ctx){
      const deletedNames=new Set(["SLASH","LAST WORD","NO_SAKI","NO SAKI"]);
      for(const button of ctx.getAttackButtons()){
        const label=button.querySelector(".attack-button-label")||button;
        const name=String(label.textContent||"").trim().toUpperCase();
        const key=button.dataset.attackKey||"";
        const baseIndex=key.startsWith("base:")?Number(key.slice(5)):-1;
        const baseName=baseIndex>=0?String(ctx.boss.playerAttacks[baseIndex]?.[0]||"").trim().toUpperCase():"";
        if(deletedNames.has(name)||deletedNames.has(baseName)||key==="skill:no-saki")ctx.deleteAttack(key);
      }
    },
    async bossTurn(ctx){
      if(ctx.state.lastStand){
        window.YEN_SHOW_AURELIUS_VFX?.("JUDGMENT OF THE PALE LOTUS // 179,999 UNAVOIDABLE","judgment");
        const owned=ctx.account?.ownedSkills||[];
        const hasDeathCheat=owned.some(value=>{
          const skill=ctx.findSkill(value);
          return /death.?cheat|immortal/i.test(String(value))||Boolean(skill?.deathCheat);
        });
        if(hasDeathCheat){
          ctx.playerHP=Math.max(1,ctx.playerHP-179999);
          if(ctx.playerHP<=0)ctx.playerHP=1;
          ctx.setMessage("DEATH-CHEAT PASSIVE // JUDGMENT CANNOT CLAIM YOUR SOUL.");
        }else{
          ctx.damagePlayer(179999);
          ctx.setMessage("JUDGMENT OF THE PALE LOTUS // 179,999 UNAVOIDABLE DAMAGE.");
        }
        ctx.updateHP();
        await ctx.wait(700);
        if(ctx.playerHP<=0)ctx.lose();
        return;
      }
      if(ctx.state.stage===5&&!ctx.state.divinitySuppressed){
        const healing=Math.min(25000000000,ctx.boss.maxHP-ctx.bossHP);
        ctx.bossHP+=healing;
        ctx.setMessage(`THE FINAL COUNTDOWN // AURELIUS REGENERATES ${ctx.fmt(healing)} HP.`);
        window.YEN_SHOW_AURELIUS_VFX?.("THE FINAL COUNTDOWN // +25,000,000,000 HP","regeneration");
      }
      ctx.state.divinitySuppressed=false;
      if(ctx.state.stage===4){
        ctx.setMessage("CHAIN LIGHTNING // PERFECT PARRY SHATTERS ON THE FIRST STRIKE.");
        for(let hit=1;hit<=4;hit++){
          if(ctx.playerHP<=0)return;
          if(hit===1&&Number(ctx.state.bossTurnSkip||0)>0)ctx.state.bossTurnSkip=0;
          const base=23000;
          const damage=Math.round(base*ctx.gauntletSoulDamageMultiplier);
          const dealt=Math.min(ctx.playerHP,damage);
          window.YEN_SHOW_AURELIUS_VFX?.(`CHAIN LIGHTNING // ${hit}/4`,"lightning");
          ctx.damagePlayer(dealt);
          ctx.updateHP();
          ctx.setMessage(`CHAIN LIGHTNING // ${hit}/4 // ${ctx.fmt(dealt)} DAMAGE.`);
          ctx.shake();
          await ctx.wait(170);
          if(ctx.playerHP<=0){ctx.lose();return;}
        }
      }else{
        const move=ctx.pick(Object.values(ctx.boss.attacks));
        const base=ctx.randomInt(...move.damage);
        const stageMultiplier=1+Math.max(0,ctx.state.stage-1)*.15;
        const damage=Math.round(base*stageMultiplier*ctx.gauntletSoulDamageMultiplier);
        const dealt=Math.min(ctx.playerHP,damage);
        window.YEN_SHOW_AURELIUS_VFX?.(move.name,"strike");
        ctx.damagePlayer(dealt);
        ctx.updateHP();
        ctx.setMessage(`AURELIUS // ${move.name} // ${ctx.fmt(dealt)} DAMAGE.`);
        ctx.shake();
        await ctx.wait(650);
      }
      if(ctx.state.scrambleTurns>0){
        ctx.state.scrambleTurns--;
        if(ctx.state.scrambleTurns===0)this.restoreScrambledCards(ctx);
      }
      if(ctx.playerHP<=0)ctx.lose();
    },
    cleanup(ctx){this.restoreScrambledCards(ctx);}
  }
};
