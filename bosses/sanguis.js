window.YEN_BOSSES=window.YEN_BOSSES||{};

const SANGUIS_SKILL_NAMES=[
  "Crimson Crosscut","Brother's Rebuke","Bloodline Sever","Hollow Moon Draw","Scarlet Guillotine",
  "Vowbreaker Rush","Red Wake","Thousandfold Feint","Eclipse Rend","Sanguine Spiral",
  "Horizon Splitter","Quietus Bloom","Blood Oath Reversal","Dread Crown Slash","Grief Engine",
  "Final Brother","Ruinous Waltz","Nightglass Edge","Crimson Verdict","Red Horizon",
  "Heart-Thread Cut","Pale Blood Nova","Rift-Carver","Sable Requiem","Unmaking Arc",
  "Crown of Ruin","Last Light Sever","Scarlet Undertow","Broken Halo","Vesper Rend",
  "Red Godfall","Blood Mirror","Ashen Cross","Brother's End","Dusk Engine",
  "Hollow Throne","Sanguine Collapse","Mercy Denied","Black Rose Divide","Gravewind",
  "Oath-Eater","Final Eclipse","Scarlet Dominion","Heirloom of Pain","Worldsplitter"
];
const SANGUIS_TRIAL_ACTIONS=["LEFT","RIGHT","PARRY"];
const SANGUIS_TRIAL_KEYS={
  LEFT:["arrowleft","a"],
  RIGHT:["arrowright","d"],
  PARRY:[" ","f"]
};
const SANGUIS_SKILLS=[
  ...SANGUIS_SKILL_NAMES.map((name,index)=>({
    name,kind:"strike",damage:[28000+index*350,39000+index*450],hits:index%9===8?3:index%4===0?2:1
  })),
  ...SANGUIS_SKILL_NAMES.map((name,index)=>({
    name:`${name} // PERFECT PARRY`,kind:"trial",
    difficulty:Math.min(3,1+Math.floor(index/15)),damage:[34000+index*420,47000+index*520]
  }))
];

function sanguisParryTrial(ctx,skill){
  return new Promise(resolve=>{
    const overlay=document.createElement("div");
    overlay.className="sanguis-trial";
    overlay.innerHTML='<div class="sanguis-trial-vignette"></div><div class="sanguis-trial-card"><p class="section-kicker">SANGUIS // COUNTER READ</p><h2 class="sanguis-trial-title"></h2><p class="sanguis-trial-caption">READ THE CUT. INPUT THE COUNTER BEFORE THE NEXT STRIKE.</p><div class="sanguis-trial-sequence"></div><div class="sanguis-trial-progress"><i></i></div><div class="sanguis-trial-controls"><button data-action="LEFT">←</button><button data-action="PARRY">PARRY</button><button data-action="RIGHT">→</button></div><p class="sanguis-trial-help">A / ← &nbsp; PARRY: F / SPACE &nbsp; D / →</p></div>';
    document.body.appendChild(overlay);
    const title=overlay.querySelector(".sanguis-trial-title");
    const sequence=overlay.querySelector(".sanguis-trial-sequence");
    const progress=overlay.querySelector(".sanguis-trial-progress i");
    const actions=Array.from({length:skill.difficulty+2},()=>SANGUIS_TRIAL_ACTIONS[Math.floor(Math.random()*SANGUIS_TRIAL_ACTIONS.length)]);
    let index=0,done=false,frame=0;
    const started=performance.now();
    const showCue=()=>{
      const action=actions[index];
      sequence.innerHTML="";
      actions.forEach((value,i)=>{
        const cue=document.createElement("span");
        cue.className=`sanguis-cue ${i<index?"complete":""} ${i===index?"current":""}`;
        cue.textContent=value==="PARRY"?"✦":value==="LEFT"?"←":"→";
        sequence.appendChild(cue);
      });
      title.textContent=action==="PARRY"?"PARRY":`DODGE ${action}`;
      progress.style.width=`${index/actions.length*100}%`;
    };
    const finish=success=>{
      if(done)return;
      done=true;
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown",keydown);
      overlay.removeEventListener("click",click);
      overlay.remove();
      if(ctx.state.trialCancel===cancel)delete ctx.state.trialCancel;
      resolve(success);
    };
    const answer=action=>{
      if(done)return;
      if(action!==actions[index]){finish(false);return;}
      index++;
      if(index===actions.length){progress.style.width="100%";finish(true);return;}
      showCue();
    };
    const keydown=event=>{
      const key=event.key.toLowerCase();
      const action=Object.keys(SANGUIS_TRIAL_KEYS).find(name=>SANGUIS_TRIAL_KEYS[name].includes(key));
      if(!action)return;
      event.preventDefault();
      answer(action);
    };
    const click=event=>{
      const button=event.target.closest("[data-action]");
      if(button)answer(button.dataset.action);
    };
    const cancel=()=>finish(null);
    const update=now=>{
      if(done)return;
      const elapsed=now-started;
      progress.style.width=`${Math.max(index/actions.length*100,Math.min(99,elapsed/(3900-skill.difficulty*350)*100))}%`;
      if(elapsed>=3900-skill.difficulty*350){finish(false);return;}
      frame=requestAnimationFrame(update);
    };
    showCue();
    ctx.state.trialCancel=cancel;
    window.addEventListener("keydown",keydown);
    overlay.addEventListener("click",click);
    frame=requestAnimationFrame(update);
  });
}

window.YEN_BOSSES.sanguis={
  id:"sanguis",
  hiddenFromLobby:true,
  name:"SANGUIS",
  stars:"999999999999999999999999999999999",
  title:"THE CRIMSON HEIR // BROTHER OF THE SERAPH",
  battleTitle:"I WON'T LET YOU GET TO THE END",
  maxHP:"1000000000000000000000000000000000",
  playerMaxHP:180000,
  reward:"999999999999999999999999999999999",
  rewardBadge:"badge-of-honor",
  cardImage:"assets/Sanguis.png",
  idle:"assets/Sanguis.png",
  fight:"assets/Sanguis.png",
  music:"assets/korthas-theme.mp3",
  battleBackground:"assets/VVF.gif",
  battleClass:"sanguis-battle",
  intro:[
    "Well...",
    "Who knew a hunter like you could make it this far and challenge my brother?",
    "I won't let you get to the end."
  ],
  readyMessage:"Sanguis reads every weapon, every habit, every breath.",
  playerAttacks:[
    ["SLASH",9000,21000,["Your blade cuts through the crimson guard."]],
    ["LAST WORD",12000,20000,["The final word tears through Sanguis's defense."]],
    ["No_Saki",18000,26000,["No_Saki marks the heir with a silver wound."]]
  ],
  attacks:[],
  hooks:{
    createState(){return {stage:1,turn:0,trackedWeapons:{},lastWeapon:null,repeatStreak:0,highestWeaponDamage:0,weaponHits:0,totalPlayerDamage:0,damageTaken:0,lastSeenHP:0,trialCancel:null};},
    async onStart(ctx){
      ctx.state.lastSeenHP=ctx.playerHP;
      ctx.setPhase("STAGE 1 // THE BLOOD REMEMBERS");
      ctx.setStatus("45 STRIKES // 45 COUNTER TRIALS // PATTERN TRACKING ACTIVE");
      ctx.setBossAura("sanguis-aura");
      await ctx.wait(700);
    },
    applyIncomingDamage(ctx,damage){
      const next=Math.max(0,ctx.bossHP-damage);
      if(ctx.state.stage===1&&next<=ctx.boss.maxHP*.5){
        ctx.bossHP=ctx.boss.maxHP*.5;
        ctx.state.stage=2;
        ctx.setPhase("STAGE 2 // BROTHER'S LAST VOW");
        ctx.setStatus("STAGE 2 // PERFECT COMBOS // FULL PATTERN READ");
        ctx.setBossAura("sanguis-aura sanguis-aura-awakened");
        ctx.setMessage("SANGUIS // The blood remembers. Now I know every move you have.");
        window.YEN_SHOW_AURELIUS_VFX?.("SANGUIS // STAGE TWO // THE RED VOW","nirvana");
      }else{
        ctx.bossHP=next;
      }
      ctx.updateHP();
      return true;
    },
    afterPlayerHit(ctx,attack){
      const weapon=String(attack?.source?.id||attack?.name||"unknown weapon");
      const record=ctx.state.trackedWeapons[weapon]||{name:String(attack?.name||"UNKNOWN"),hits:0,total:0,best:0};
      const damage=Math.max(0,Number(ctx.lastPlayerDamage)||0);
      record.hits++;
      record.total+=damage;
      record.best=Math.max(record.best,damage);
      ctx.state.trackedWeapons[weapon]=record;
      ctx.state.weaponHits++;
      ctx.state.totalPlayerDamage+=damage;
      ctx.state.highestWeaponDamage=Math.max(ctx.state.highestWeaponDamage,damage);
      ctx.state.repeatStreak=ctx.state.lastWeapon===weapon?ctx.state.repeatStreak+1:1;
      ctx.state.lastWeapon=weapon;
      ctx.state.damageTaken+=Math.max(0,ctx.state.lastSeenHP-ctx.playerHP);
      ctx.state.lastSeenHP=ctx.playerHP;
      ctx.setStatus(`STAGE ${ctx.state.stage} // READ ${record.name.toUpperCase()} // ${ctx.state.repeatStreak}X PATTERN`);
    },
    async bossTurn(ctx){
      ctx.state.turn++;
      const pool=ctx.state.repeatStreak>=2
        ?SANGUIS_SKILLS.filter(skill=>skill.kind==="trial")
        :SANGUIS_SKILLS;
      const skill=ctx.pick(pool);
      const weapon=ctx.state.trackedWeapons[ctx.state.lastWeapon];
      if(skill.kind==="trial"){
        ctx.setMessage(`SANGUIS // ${skill.name} // HE HAS READ YOUR ${weapon?.name||"WEAPON"}. PARRY THE SEQUENCE.`);
        window.YEN_SHOW_AURELIUS_VFX?.(skill.name,"decree");
        const parried=await sanguisParryTrial(ctx,skill);
        if(parried===null)return;
        if(parried){
          const counter=Math.max(1,Math.round(Math.max(ctx.state.highestWeaponDamage,ctx.playerMaxHP*.35)));
          ctx.applyBossDamage(counter);
          ctx.state.repeatStreak=0;
          ctx.setMessage(`PERFECT COUNTER // SANGUIS READ YOUR WEAPON, BUT YOU READ HIS ${skill.name}.`);
          ctx.updateHP();
          if(ctx.bossHP<=0)await ctx.completeVictory(ctx.boss.reward,ctx.boss.name);
          return;
        }
      }
      const hpRatio=ctx.playerHP/ctx.playerMaxHP;
      const weaponPressure=Math.min(.65,Math.log10(Math.max(10,ctx.state.highestWeaponDamage))/18);
      const comboBonus=Math.min(.5,Math.max(0,ctx.state.repeatStreak-1)*.12);
      const lowSoulBonus=hpRatio<.35?.3:0;
      const multiplier=1+weaponPressure+comboBonus+lowSoulBonus+(ctx.state.stage===2?.2:0);
      const hits=skill.kind==="trial"?1:skill.hits;
      ctx.setMessage(`SANGUIS // ${skill.name} // TRACKING ${weapon?.name||"YOUR WEAPON"} // PERFECT COMBO ${hits}X.`);
      for(let hit=1;hit<=hits;hit++){
        if(ctx.playerHP<=0)return;
        const raw=ctx.randomInt(...skill.damage);
        const damage=Math.min(Math.round(raw*multiplier),Math.max(1,ctx.playerMaxHP*.45));
        const hpBefore=ctx.playerHP;
        ctx.damagePlayer(damage);
        ctx.state.damageTaken+=Math.max(0,hpBefore-ctx.playerHP);
        ctx.state.lastSeenHP=ctx.playerHP;
        ctx.updateHP();
        window.YEN_SHOW_AURELIUS_VFX?.(`${skill.name} // ${hit}/${hits}`,"bolt");
        await ctx.wait(180);
      }
      ctx.state.repeatStreak=0;
      if(ctx.playerHP<=0)ctx.lose();
    },
    async beforeVictory(ctx){
      ctx.account.defeated=ctx.account.defeated||{};
      ctx.account.defeated.aurelius=(ctx.account.defeated.aurelius||0)+1;
      ctx.savePersistent("defeated",ctx.account.defeated);
      await window.YEN_BOSSES.aurelius.hooks.beforeVictory(ctx);
    },
    cleanup(ctx){ctx.state.trialCancel?.();}
  }
};

window.YEN_BOSSES.sanguis.attacks=SANGUIS_SKILLS;
window.YEN_SANGUIS_SKILL_COUNT=SANGUIS_SKILLS.length;
window.YEN_SANGUIS_TRIAL_COUNT=SANGUIS_SKILLS.filter(skill=>skill.kind==="trial").length;
