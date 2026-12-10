window.YEN_BOSSES=window.YEN_BOSSES||{};

function aureliusShowButtonStrike(buttons){
  if(!buttons.length)return;
  const field=document.querySelector("#attack-grid");
  if(!field)return;
  const overlay=document.createElement("div");
  overlay.className="aurelius-button-strike";
  overlay.setAttribute("aria-hidden","true");
  field.appendChild(overlay);
  buttons.forEach((button,index)=>{
    const line=document.createElement("i");
    const rect=button.getBoundingClientRect();
    line.className="aurelius-strike-line";
    line.style.setProperty("--strike-x",`${rect.left+rect.width/2-field.getBoundingClientRect().left}px`);
    line.style.setProperty("--strike-delay",`${index*90}ms`);
    overlay.appendChild(line);
    button.classList.add("aurelius-button-target");
    window.setTimeout(()=>button.classList.remove("aurelius-button-target"),1400);
  });
  window.setTimeout(()=>overlay.remove(),1400);
}

function aureliusRiftbreak(ctx){
  return new Promise(resolve=>{
    const overlay=document.createElement("div");
    overlay.className="aurelius-riftbreak";
    overlay.innerHTML='<div class="rift-vignette"></div><div class="rift-header"><span>AURELIUS // RIFTBREAK</span><strong>DODGE THE DIVINE SPEARS</strong><small>SHIFT LANES. SURVIVE THE RAID.</small></div><div class="rift-hud"><span>TIME <b class="rift-timer">25.0</b></span><span>SOULS <b class="rift-lives">◆ ◆ ◆</b></span></div><div class="rift-arena"><div class="rift-lane"></div><div class="rift-lane"></div><div class="rift-lane"></div><div class="rift-hazards"></div><div class="rift-player"><i></i><b>HUNTER</b></div></div><div class="rift-controls"><button type="button" data-lane="-1" aria-label="Move left">◀</button><span>← / A&nbsp;&nbsp; MOVE&nbsp;&nbsp; D / →</span><button type="button" data-lane="1" aria-label="Move right">▶</button></div><div class="rift-callout">THE LOTUS IS LOCKING ON</div>';
    document.body.appendChild(overlay);
    const hazardLayer=overlay.querySelector(".rift-hazards");
    const player=overlay.querySelector(".rift-player");
    const timerLabel=overlay.querySelector(".rift-timer");
    const livesLabel=overlay.querySelector(".rift-lives");
    const callout=overlay.querySelector(".rift-callout");
    const started=performance.now();
    const state={lane:1,lives:3,start:started,nextStrike:started+1100,strikes:[],done:false,frame:0};
    const setLane=direction=>{
      state.lane=Math.max(0,Math.min(2,state.lane+direction));
      player.style.left=`${(state.lane+0.5)/3*100}%`;
    };
    const keydown=event=>{
      const key=event.key.toLowerCase();
      if(["arrowleft","a"].includes(key)){event.preventDefault();setLane(-1);}
      else if(["arrowright","d"].includes(key)){event.preventDefault();setLane(1);}
    };
    const click=event=>{
      const button=event.target.closest("[data-lane]");
      if(button)setLane(Number(button.dataset.lane));
    };
    const finish=success=>{
      if(state.done)return;
      state.done=true;
      cancelAnimationFrame(state.frame);
      window.removeEventListener("keydown",keydown);
      overlay.removeEventListener("click",click);
      if(ctx.state.cancelGrab===cancel)delete ctx.state.cancelGrab;
      overlay.remove();
      resolve(success);
    };
    const cancel=()=>finish(null);
    ctx.state.cancelGrab=cancel;
    window.addEventListener("keydown",keydown);
    overlay.addEventListener("click",click);
    const frame=now=>{
      if(state.done)return;
      const age=(now-state.start)/1000;
      const remaining=Math.max(0,25-age);
      timerLabel.textContent=remaining.toFixed(1);
      if(now>=state.nextStrike){
        const lane=Math.floor(Math.random()*3);
        const node=document.createElement("i");
        node.className="rift-spear";
        node.style.left=`${(lane+0.5)/3*100}%`;
        hazardLayer.appendChild(node);
        state.strikes.push({lane,impactAt:now+1050,node});
        state.nextStrike=now+Math.max(620,1100-age*18);
      }
      state.strikes=state.strikes.filter(strike=>{
        const progress=Math.min(1,(now-(strike.impactAt-1050))/1050);
        strike.node.style.setProperty("--fall-progress",progress);
        if(now<strike.impactAt)return true;
        strike.node.remove();
        if(strike.lane===state.lane){
          state.lives--;
          livesLabel.textContent="◆ ".repeat(state.lives).trim()||"—";
          callout.textContent="DIRECT HIT // SHIFT BEFORE THE NEXT STRIKE";
          overlay.classList.remove("rift-hit");
          void overlay.offsetWidth;
          overlay.classList.add("rift-hit");
          ctx.shake();
          if(state.lives<=0){finish(false);return false;}
        }else{
          callout.textContent="DODGED // THE LOTUS MISSED";
        }
        return false;
      });
      if(remaining<=0){finish(true);return;}
      state.frame=requestAnimationFrame(frame);
    };
    player.style.left="50%";
    state.frame=requestAnimationFrame(frame);
  });
}

window.YEN_BOSSES.aurelius={
  id:"aurelius",
  requiresDefeat:"draven-alucard",
  name:"AURELIUS",
  stars:"999999999999999999999999999999999",
  title:"THE STORM-LOTUS SERAPH // UNFAIR FINALITY",
  battleTitle:"MORTALS WERE NEVER MEANT TO LOOK UPON THE SUN",
  maxHP:"1000000000000000000000000000000000",
  playerMaxHP:180000,
  reward:"999999999999999999999999999999999",
  rewardBadge:"badge-of-honor",
  cardImage:"assets/Aurelius.png",
  idle:"assets/Aurelius.png",
  fight:"assets/Aurelius.png",
  defeatImage:"assets/Aurelius_Defeat.png",
  music:"assets/korthas-theme.mp3",
  battleBackground:"assets/VVF.gif",
  battleClass:"aurelius-battle",
  intro:['"Mortals were never meant to look upon the sun. Your Soul will turn to ash before you even reach my second form."'],
  readyMessage:'"Mortals were never meant to look upon the sun. Your Soul will turn to ash before you even reach my second form."',
  playerAttacks:[
    ["SLASH",9000,21000,["Your blade meets a wall of red-black light.","A lotus fracture flickers in the dark."]],
    ["LAST WORD",12000,20000,["Your final word tears through the neon storm.","The Seraph rewrites the impact."]],
    ["No_Saki",18000,26000,["No_Saki cuts across the divine decree.","A silver mark flashes beneath Aurelius."]]
  ],
  attacks:[
    {name:"PALE TEMPEST",damage:[36000,46000],vfx:"tempest"},
    {name:"SOVEREIGN'S DECREE",damage:[42000,52000],vfx:"decree"},
    {name:"LOTUS JUDGMENT",damage:[48000,58000],vfx:"judgment"}
  ],
  hooks:{
    createState(){return {stage:1,petals:9,petalHP:25000000000,attacksRemaining:180,scrambleTurns:0,scrambledNames:[],healingDisabled:false,lastStand:false,judgmentPending:false,judgmentDone:false,divinitySuppressed:false,turn:0};},
    async onStart(ctx){
      ctx.state.attacksRemaining=Math.max(180,ctx.getAttackButtons().length);
      ctx.setStatus("STAGE 1 // THE GILDED HALO // 9 CELESTIAL PETALS");
      window.YEN_SHOW_AURELIUS_VFX?.("THE GILDED HALO // NINE PETALS ASCEND","halo");
      await ctx.wait(700);
    },
    beforePlayerAttack(ctx){
      if(ctx.state.attacksRemaining<=0){ctx.setMessage("STATIC TAX // NO ATTACKS REMAINING.");return true;}
      ctx.state.attacksRemaining=Math.max(0,ctx.state.attacksRemaining-3);
      ctx.state.paralyzeMiss=ctx.state.stage>=3&&Math.random()<.3;
      ctx.updateHP();
      ctx.setMessage("STATIC TAX // THIS CARD COSTS THREE ATTACKS REMAINING.");
      window.YEN_SHOW_AURELIUS_VFX?.("STATIC TAX // THREE ATTACKS REMAINING","tax");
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
        ctx.state.petalHP=Math.max(0,ctx.state.petalHP-damage);
        coreDamage=Math.round(damage*.01);
        if(ctx.state.petalHP<=0){
          ctx.state.petals--;
          ctx.state.petalHP=ctx.state.petals>0?25000000000:0;
          window.YEN_SHOW_AURELIUS_VFX?.(`CELESTIAL PETAL SHATTERED // ${ctx.state.petals} REMAIN`,"petal");
          ctx.setMessage(`CELESTIAL PETAL SHATTERED // ${ctx.state.petals} PETAL${ctx.state.petals===1?"":"S"} REMAIN. THE SERAPH STILL RESISTS 99% OF DAMAGE.`);
        }
      }
      if(coreDamage>=ctx.bossHP&&!ctx.state.lastStand){
        ctx.bossHP=1;
        ctx.state.lastStand=true;
        ctx.state.judgmentPending=true;
        ctx.setStatus("FALSE DEATH // JUDGMENT OF THE PALE LOTUS");
        ctx.setMessage("FALSE DEATH // AURELIUS FREEZES AT 1 HP. THE PALE LOTUS BEGINS ITS FINAL JUDGMENT.");
        window.YEN_SHOW_AURELIUS_VFX?.("FALSE DEATH // ONE LAST TURN","last-stand");
      }else if(ctx.state.lastStand){
        ctx.bossHP=ctx.state.judgmentDone?0:1;
      }else{
        ctx.bossHP=Math.max(0,ctx.bossHP-coreDamage);
      }
      ctx.updateHP();
      return true;
    },
    async afterPlayerHit(ctx,attack){
      const wasTempest=ctx.state.stage===2;
      this.advanceStage(ctx);
      if(wasTempest&&ctx.lastPlayerDamage>10000000000)this.scrambleCards(ctx);
      const suppressionCards=new Set(["trident-of-co-op","deathsringer","auralis-nyxara"]);
      if(ctx.state.stage===5&&suppressionCards.has(String(attack?.source?.id||""))){
        ctx.state.divinitySuppressed=true;
        ctx.setMessage("DIVINITY SUPPRESSED // AURELIUS CANNOT REGENERATE THIS TURN.");
        window.YEN_SHOW_AURELIUS_VFX?.("DIVINITY SUPPRESSED","suppressed");
      }
    },
    advanceStage(ctx){
      const thresholds=[null,.8,.6,.4,.2];
      const names=["","THE GILDED HALO","PALE TEMPEST","SOVEREIGN'S DECREE","DORMANT POWER AWAKENED","NIRVANA APOCALYPSE"];
      while(ctx.state.stage<5&&ctx.bossHP/ctx.boss.maxHP<=thresholds[ctx.state.stage]){
        ctx.state.stage++;
        ctx.setPhase(`STAGE ${ctx.state.stage} // ${names[ctx.state.stage]}`);
        if(ctx.state.stage===2){
          ctx.setStatus("STAGE 2 // PALE TEMPEST // CARD NAMES SCRAMBLE");
          window.YEN_SHOW_AURELIUS_VFX?.("PALE TEMPEST // THE WINGS UNFURL","tempest");
        }else if(ctx.state.stage===3){
          ctx.state.petals+=4;
          ctx.state.petalHP=25000000000;
          ctx.setStatus("STAGE 3 // SOVEREIGN'S DECREE // FOUR PETALS REGROWN");
          this.deleteLowTierCards(ctx);
          window.YEN_SHOW_AURELIUS_VFX?.("RULE REWRITE // FOUR PETALS REGROWN","decree");
        }else if(ctx.state.stage===4){
          ctx.playerMaxHP=Math.floor(ctx.playerMaxHP/2);
          ctx.playerHP=Math.min(ctx.playerHP,ctx.playerMaxHP);
          ctx.state.healingDisabled=true;
          ctx.buildAttackButtons();
          ctx.setStatus("STAGE 4 // SOUL CRUSH // HEALING SEALED");
          window.YEN_SHOW_AURELIUS_VFX?.("SOUL CRUSH // MAXIMUM SOUL HP HALVED","crush");
        }else{
          ctx.setStatus("STAGE 5 // NIRVANA APOCALYPSE // DIVINITY REGENERATES");
          window.YEN_SHOW_AURELIUS_VFX?.("NIRVANA APOCALYPSE // TRUE SERAPH FORM","nirvana");
        }
        ctx.setMessage(`AURELIUS // STAGE ${ctx.state.stage}: ${names[ctx.state.stage]}.`);
      }
      ctx.updateHP();
    },
    scrambleCards(ctx){
      if(ctx.state.scrambleTurns>0)return;
      const buttons=ctx.getAttackButtons().filter(button=>!button.disabled&&button.dataset.ignoreAureliusCurse!=="true");
      const selected=buttons.slice().sort(()=>Math.random()-.5).slice(0,Math.ceil(buttons.length/2));
      ctx.state.scrambledNames=selected.map((button,index)=>{
        const label=button.querySelector(".attack-button-label")||button;
        const original=label.textContent;
        label.textContent=`UNKNOWN SIGIL ${String(index+1).padStart(2,"0")}`;
        button.classList.add("aurelius-scrambled");
        return {button,label,original};
      });
      ctx.state.scrambleTurns=2;
      window.YEN_SHOW_AURELIUS_VFX?.("HEAVENLY RETRIBUTION // HALF YOUR DECK BLINDED","scramble");
    },
    restoreScrambledCards(ctx){
      for(const entry of ctx.state.scrambledNames||[]){
        if(entry.label.isConnected)entry.label.textContent=entry.original;
        entry.button.classList.remove("aurelius-scrambled");
      }
      ctx.state.scrambledNames=[];
      ctx.state.scrambleTurns=0;
    },
    deleteLowTierCards(ctx){
      const forbidden=new Set(["SLASH","LAST WORD","NO_SAKI","NO SAKI"]);
      for(const button of ctx.getAttackButtons()){
        const label=button.querySelector(".attack-button-label")||button;
        const name=String(label.textContent||"").trim().toUpperCase();
        const key=button.dataset.attackKey||"";
        if(forbidden.has(name)||key==="skill:no-saki"||key==="base:0"||key==="base:1")ctx.deleteAttack(key);
      }
    },
    async bossTurn(ctx){
      ctx.state.turn++;
      if(ctx.state.lastStand){
        if(ctx.state.judgmentPending)await this.finalJudgment(ctx);
        return;
      }
      if(ctx.state.stage===5&&!ctx.state.divinitySuppressed){
        const healing=Math.min(25000000000,ctx.boss.maxHP-ctx.bossHP);
        ctx.bossHP+=healing;
        window.YEN_SHOW_AURELIUS_VFX?.("THE FINAL COUNTDOWN // +25,000,000,000 HP","regeneration");
      }
      ctx.state.divinitySuppressed=false;
      if(ctx.state.turn%3===1){
        ctx.setMessage("RIFTBREAK // AURELIUS HAS SEALED THE ARENA.");
        window.YEN_SHOW_AURELIUS_VFX?.("RIFTBREAK // DODGE THE DIVINE SPEARS","grab");
        const survived=await aureliusRiftbreak(ctx);
        if(survived===null)return;
        if(survived){
          const damage=ctx.boss.maxHP*.19;
          ctx.applyBossDamage(damage);
          ctx.setMessage("RIFTBREAK CLEARED // THE SPEARS SHATTER AGAINST YOUR WILL.");
          window.YEN_SHOW_AURELIUS_VFX?.("RIFTBREAK CLEARED // THE SERAPH STAGGERS","grab-win");
          this.advanceStage(ctx);
          if(ctx.state.lastStand&&ctx.state.judgmentPending)await this.finalJudgment(ctx);
          if(ctx.bossHP<=0)await ctx.completeVictory(ctx.boss.reward,ctx.boss.name);
        }else{
          window.YEN_SHOW_AURELIUS_VFX?.("RIFTBREAK FAILED // THE SPEARS FIND THEIR MARK","grab-fail");
          ctx.damagePlayer(65000);
          ctx.setMessage("RIFTBREAK FAILED // AURELIUS STRIKES FOR 65,000 DAMAGE.");
          ctx.updateHP();
          if(ctx.playerHP<=0)ctx.lose();
        }
        return;
      }
      if(ctx.state.turn%2===0)this.strikeAttackButtons(ctx);
      if(ctx.state.stage===4){
        ctx.setMessage("CHAIN LIGHTNING // PERFECT PARRY SHATTERS ON THE FIRST STRIKE.");
        for(let hit=1;hit<=4;hit++){
          if(ctx.playerHP<=0)return;
          if(hit===1&&Number(ctx.state.bossTurnSkip||0)>0)ctx.state.bossTurnSkip=0;
          window.YEN_SHOW_AURELIUS_VFX?.(`CHAIN LIGHTNING // ${hit}/4`,"bolt");
          ctx.damagePlayer(23000);
          ctx.updateHP();
          ctx.setMessage(`CHAIN LIGHTNING // ${hit}/4 // SOUL STRUCK.`);
          await ctx.wait(170);
          if(ctx.playerHP<=0){ctx.lose();return;}
        }
      }else{
        const move=ctx.pick(ctx.boss.attacks);
        const damage=Math.round(ctx.randomInt(...move.damage)*(1+Math.max(0,ctx.state.stage-1)*.15));
        const dealt=Math.round(damage*ctx.gauntletSoulDamageMultiplier);
        window.YEN_SHOW_AURELIUS_VFX?.(move.name,move.vfx);
        ctx.damagePlayer(damage);
        ctx.updateHP();
        ctx.setMessage(`AURELIUS // ${move.name} // ${ctx.fmt(dealt)} DAMAGE.`);
        await ctx.wait(650);
      }
      if(ctx.state.scrambleTurns>0&&--ctx.state.scrambleTurns===0)this.restoreScrambledCards(ctx);
      if(ctx.playerHP<=0)ctx.lose();
    },
    async finalJudgment(ctx){
      ctx.state.judgmentPending=false;
      ctx.state.judgmentDone=true;
      window.YEN_SHOW_AURELIUS_VFX?.("JUDGMENT OF THE PALE LOTUS // 179,999 UNAVOIDABLE","judgment");
      const hasDeathCheat=(ctx.account?.ownedSkills||[]).some(value=>{
        const skill=ctx.findSkill(value);
        return /death.?cheat|immortal/i.test(String(value))||Boolean(skill?.deathCheat);
      });
      if(hasDeathCheat)ctx.playerHP=Math.max(1,ctx.playerHP-179999);
      else ctx.damagePlayer(179999);
      ctx.updateHP();
      await ctx.wait(700);
      if(ctx.playerHP<=0)ctx.lose();
    },
    strikeAttackButtons(ctx){
      const buttons=ctx.getAttackButtons().filter(button=>!button.disabled);
      const vulnerable=buttons.filter(button=>!button.dataset.attackKey?.startsWith("base:"));
      const selected=(vulnerable.length?vulnerable:buttons).slice().sort(()=>Math.random()-.5).slice(0,Math.min(2,vulnerable.length||buttons.length));
      if(!selected.length)return;
      aureliusShowButtonStrike(selected);
      selected.forEach(button=>ctx.breakAttackForMatches(button.dataset.attackKey,10));
      ctx.setMessage("SOVEREIGN'S DECREE // TARGETED ATTACKS SHATTER FOR TEN MATCHES.");
    },
    async onDefeat(ctx){
      ctx.bossAttackEnabled(false);
      ctx.setCharacter(ctx.boss.defeatImage);
      ctx.setPhase("AURELIUS DEFEATED // FINISH HIM");
      ctx.setStatus("THE SERAPH HAS FALLEN");
      ctx.setMessage("The Storm-Lotus Seraph collapses. End this.");
      ctx.showFlash();
      ctx.shake();
      const grid=document.getElementById("attack-grid");
      [...grid.children].forEach(button=>button.classList.add("defeat-fade"));
      await ctx.wait(620);
      grid.classList.add("finishing-state");
      grid.innerHTML="";
      const finish=document.createElement("button");
      finish.className="finish-him-button";
      finish.innerHTML="<span>FINISH HIM</span><small>THE FINAL BLOW</small>";
      finish.onclick=async()=>{
        if(ctx.isBusy())return;
        ctx.setBusy(true);
        finish.disabled=true;
        ctx.setMessage("YOU DRIVE THE FINAL BLOW INTO AURELIUS.");
        ctx.showFlash();
        ctx.shake();
        const punishment=Math.round(ctx.playerMaxHP*.6*ctx.gauntletSoulDamageMultiplier);
        ctx.playerHP=Math.max(1,ctx.playerHP-punishment);
        ctx.updateHP();
        window.YEN_SHOW_AURELIUS_VFX?.("THE SERAPH'S LAST BREATH // SOUL SHATTER","last-stand");
        await ctx.wait(850);
        const sanguis=window.YEN_BOSSES.sanguis;
        if(!sanguis)throw new Error("Sanguis boss data is not loaded.");
        for(const line of sanguis.intro){
          ctx.setMessage(line);
          ctx.addMessageClass("defeat-text");
          await ctx.wait(1800);
        }
        ctx.removeMessageClass("defeat-text");
        ctx.setPhase("THE BROTHER'S CHALLENGE // SANGUIS");
        await ctx.transformBoss(sanguis);
      };
      grid.appendChild(finish);
      document.getElementById("attack-count").textContent="01 FINAL BLOW";
      setTimeout(()=>finish.classList.add("shaking-letters"),80);
    },
    async beforeVictory(ctx){
      ctx.account.gauntletSoulDamageMultiplier=1;
      ctx.savePersistent("gauntlet-damage",1);
      const overlay=document.createElement("div");
      overlay.className="aurelius-honor-screen";
      overlay.innerHTML='<div class="honor-copy"></div>';
      document.body.appendChild(overlay);
      const copy=overlay.querySelector(".honor-copy");
      const lines=[
        "You spent hours.",
        "Maybe days to get to this point.",
        "Not that many hunters make it this far.",
        "The fact you never gave up proves you're a true hunter.",
        "I admire that.",
        "Here. Take this.",
        "It's the Badge of Honor. One of the rarest badges in the game so far.",
        "We hope this game brings you happiness as much as the lancais are."
      ];
      for(const line of lines){
        const paragraph=document.createElement("p");
        paragraph.textContent=line;
        copy.appendChild(paragraph);
        requestAnimationFrame(()=>paragraph.classList.add("visible"));
        await ctx.wait(1250);
      }
      copy.classList.add("honor-copy-out");
      await ctx.wait(450);
      await ctx.wait(2000);
      overlay.remove();
    },
    cleanup(ctx){
      ctx.state.cancelGrab?.();
      this.restoreScrambledCards(ctx);
    }
  }
};
