<script>
  // Opening a chest. The cards are the learner's before anything moves: onopen stores the result first, and the
  // rest is only showing it. Closing the app in the middle loses nothing; the cards can be looked through again.
  // With reduced motion, or in Kjedelig, the same steps come without flying, shaking or light.
  import {onMount, tick, untrack} from 'svelte';
  import CardFace from './CardFace.svelte';
  import CardBack from './CardBack.svelte';
  import ChestArt from './ChestArt.svelte';
  import {createSounds} from './sound.js';
  import {CHESTS} from './rules.js';
  import {KINDS, RARITY_RANK, rarityLabel} from './catalogue.js';
  import {bestRarity} from './record.js';
  let {chest, catalogue, maps = [], look = 'fun', sound = true, waiting = 0, onopen, ondone, onnext, onsound, onstate = () => {}} = $props();

  const CARD = {w: 232, h: 325};
  const LIGHT = {vanlig: '#fff0c2', sjelden: '#8fd0f7', epos: '#d9a6ff', legende: '#ffd75e'};
  const calm = untrack(() => look === 'boring') || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const sounds = createSounds({enabled: () => sound});

  // closed → charging → turning → grid. A chest that was opened earlier starts on the grid with every card turned.
  let phase = $state(untrack(() => chest.openedAt ? 'grid' : 'closed'));
  let results = $state.raw(untrack(() => chest.results || []));
  let turned = $state(untrack(() => (chest.results || []).map(() => true)));
  let center = $state(-1), dealt = $state(false), busy = $state(false), late = $state(false);
  let picked = $state(-1), problem = $state(''), say = $state('');
  let size = $state({w: 386, h: 780});
  let root, stage = $state(), chestEl = $state(), lidEl = $state(), insideEl = $state(), lockEl = $state(), seamEl = $state(), flashEl = $state(), ringEl = $state(), sparks = $state(), heading = $state();
  let kind = $derived(CHESTS[chest.type]);
  let cards = $derived(results.map(row => ({...row, card: catalogue.byId.get(row.id)})).filter(row => row.card));
  let left = $derived(turned.filter(value => !value).length);
  let light = $derived(center >= 0 && turned[center] ? LIGHT[cards[center].card.quiet ? 'vanlig' : cards[center].card.rarity] : LIGHT.vanlig);
  let shown = $derived(phase === 'grid' && picked >= 0 && turned[picked] ? cards[picked] : null);
  const setTitle = card => catalogue.setById.get(card.set)?.title || '';
  $effect(() => { onstate({chest: chest.id, type: chest.type, phase, turned: turned.filter(Boolean).length, cards: results.length, card: shown?.id || (center >= 0 ? cards[center]?.id : null)}); });

  // Every step waits through this, so skipping or leaving stops the rest of the show at once.
  let run = 0;
  const wait = ms => { const mine = run; return new Promise(resolve => setTimeout(() => resolve(mine === run), ms)); };

  onMount(() => {
    document.documentElement.classList.add('chest-open');
    // Everything behind the stage is out of reach for touch and VoiceOver; the feedback button is not.
    const behind = [...document.querySelectorAll('.app-header,.bottom-nav,.skip-link'), ...(root.parentElement?.children || [])].filter(node => node !== root && !node.inert);
    for (const node of behind) node.inert = true;
    const measure = () => { if (stage) size = {w: stage.clientWidth, h: stage.clientHeight}; };
    measure();
    const watcher = new ResizeObserver(measure); watcher.observe(stage);
    if (phase === 'grid') picked = best();
    heading?.focus({preventScroll: true});
    return () => { run++; watcher.disconnect(); sounds.dispose(); document.documentElement.classList.remove('chest-open'); for (const node of behind) node.inert = false; };
  });

  const best = () => cards.reduce((top, row, index) => top < 0 || RARITY_RANK[row.card.rarity] > RARITY_RANK[cards[top].card.rarity] ? index : top, -1);

  // Where each card is on the stage. The elements only ever move with transform.
  let big = $derived(Math.max(.62, Math.min(1, (size.h - 240) / CARD.h, (size.w - 60) / CARD.w)));
  let middle = $derived(102 + CARD.h * big / 2);
  function place(index) {
    const n = cards.length, slot = index - (n - 1) / 2;
    if (!dealt) return `translate3d(0,${size.h * .46 - CARD.h / 2}px,0) scale(.08) rotate(${slot * 40}deg)`;
    if (index === center) return `translate3d(0,${middle - CARD.h / 2}px,0) scale(${big})`;
    // A fan in the middle until the first card is picked. Then every card has its own small place in a row at the top,
    // face down or turned, so nothing covers the text under the one in the middle.
    if (center < 0) return `translate3d(${slot * (cards.length > 4 ? 50 : 60)}px,${size.h * .45 + slot * slot * 9 - CARD.h / 2}px,0) rotate(${slot * 9}deg) scale(${Math.min(.56, size.w / 640)})`;
    return `translate3d(${slot * 66}px,${46 - CARD.h / 2}px,0) scale(.25)`;
  }

  function burst(count, colours, {x = size.w / 2, y = middle, reach = 210, time = 1000, up = 0} = {}) {
    if (!sparks || calm) return;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('i'), angle = Math.PI * 2 * i / count + Math.random() * .5, far = reach * (.45 + Math.random() * .6), px = 4 + Math.random() * 8;
      dot.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${px}px;height:${px}px;margin:-${px / 2}px;background:${colours[i % colours.length]};${i % 3 ? 'border-radius:50%' : ''};pointer-events:none`;
      sparks.append(dot);
      const dx = Math.cos(angle) * far, dy = Math.sin(angle) * far - up;
      dot.animate([{transform: 'translate3d(0,0,0) scale(.2)', opacity: 1}, {transform: `translate3d(${dx * .8}px,${dy * .8}px,0) scale(1) rotate(160deg)`, opacity: 1, offset: .45}, {transform: `translate3d(${dx}px,${dy + 70}px,0) scale(0) rotate(320deg)`, opacity: 0}], {duration: time * (.75 + Math.random() * .5), easing: 'cubic-bezier(.12,.7,.35,1)', fill: 'forwards'}).finished.then(() => dot.remove(), () => dot.remove());
    }
  }

  async function open() {
    if (phase !== 'closed') return;
    problem = ''; sounds.wake(); phase = 'charging';
    let opened = null;
    try { opened = await onopen(chest.id); } catch (error) { problem = error?.message || 'Kisten kunne ikke åpnes.'; }
    if (!opened) { problem ||= 'Kisten kunne ikke åpnes. Prøv igjen.'; phase = 'closed'; return; }
    results = opened.results; turned = opened.results.map(() => false);
    if (calm) { sounds.play('open'); phase = 'grid'; return; }
    const glow = LIGHT[bestRarity(results.map(row => row.id), catalogue)];
    sounds.play('rattle');
    // It wakes up: three shakes, each harder, with light in the gap under the lid.
    chestEl.animate([0, -2, 2, -1, 0, 0, 0, -3.5, 3.5, -3, 2, 0, 0, -6, 6, -6, 5, -3, 0].map((turn, i) => ({transform: `rotate(${turn}deg) scale(${1 + (i % 6 === 2 ? .03 : 0)}, ${1 - (i > 12 && i < 18 ? .04 : 0)})`})), {duration: 1050, easing: 'linear'});
    seamEl.style.background = glow;
    seamEl.animate([{opacity: 0}, {opacity: .5, offset: .4}, {opacity: .35, offset: .55}, {opacity: 1}], {duration: 1050, fill: 'forwards'});
    if (!await wait(1050)) return;
    sounds.play('open');
    lockEl.animate([{transform: 'none', opacity: 1}, {transform: 'translate3d(14px,150px,0) rotate(70deg)', opacity: 0}], {duration: 520, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards'});
    // The lid swings back: its front folds up and out of sight, then its inside folds out behind.
    lidEl.animate([{transform: 'translateY(0) scaleY(1)'}, {transform: 'translateY(-34%) scaleY(.05)', opacity: 1, offset: .99}, {transform: 'translateY(-34%) scaleY(.05)', opacity: 0}], {duration: 170, easing: 'ease-in', fill: 'forwards'});
    insideEl.animate([{transform: 'scaleY(0)', opacity: 1}, {transform: 'scaleY(1.14)', opacity: 1, offset: .55}, {transform: 'scaleY(.95)', opacity: 1, offset: .78}, {transform: 'scaleY(1)', opacity: 1}], {duration: 430, delay: 150, easing: 'ease-out', fill: 'forwards'});
    flashEl.animate([{opacity: 0, transform: 'scale(.3)'}, {opacity: .95, transform: 'scale(1)', offset: .3}, {opacity: 0, transform: 'scale(1.5)'}], {duration: 850, delay: 90, easing: 'ease-out'});
    late = true;
    burst(30, [glow, '#fff6dc', '#f4ba3e', '#ef6c42'], {y: size.h * .47, reach: 260, time: 1250, up: 90});
    if (!await wait(360)) return;
    // Cards leave the chest one after the other while the chest sinks away.
    dealt = true; cards.forEach((_, i) => setTimeout(() => sounds.play('deal'), i * 95));
    chestEl.animate([{transform: 'none', opacity: 1}, {transform: `translate3d(0,${size.h * .55}px,0) scale(.8)`, opacity: 0}], {duration: 900, delay: 330, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'forwards'});
    if (!await wait(1150)) return;
    phase = 'turning'; await tick(); say = `${cards.length} kort. Velg et kort for å snu det.`;
  }

  const announce = row => `${rarityLabel(row.card.rarity)}: ${row.card.title}. ${row.new ? 'Nytt kort' : `Har fra før, ${row.dust} støv`}. ${setTitle(row.card)}.`;

  async function turn(index) {
    if (phase === 'grid') {
      if (!turned[index]) { sounds.play('flip'); turned[index] = true; say = announce(cards[index]); }
      picked = index; return;
    }
    if (phase !== 'turning' || busy) return;
    if (index === center) return next();
    // A card that has been turned can be brought back to the middle.
    if (turned[index]) { center = index; say = announce(cards[index]); return; }
    busy = true; sounds.play('deal');
    center = index;
    const {quiet, rarity} = cards[index].card, rank = quiet ? 0 : RARITY_RANK[rarity], element = stage.querySelector(`[data-card="${index}"] .flip`);
    if (!await wait(430)) return;
    if (rank >= 2) {
      // A rare card stays a moment before it turns, with its own light around it.
      ringEl.style.color = LIGHT[cards[index].card.rarity];
      ringEl.animate([{opacity: 0, transform: 'scale(.7)'}, {opacity: .9, transform: 'scale(1.02)'}], {duration: rank === 3 ? 900 : 560, easing: 'ease-in', fill: 'forwards'});
      element.animate([0, -1, 1.2, -1.4, 1.6, -1.8, 2, 0].map(value => ({transform: `rotate(${value}deg) scale(${1 + Math.abs(value) * .012})`})), {duration: rank === 3 ? 900 : 560});
      if (!await wait(rank === 3 ? 900 : 560)) return;
    }
    sounds.play('flip'); turned[index] = true;
    if (!await wait(250)) return;
    const colour = LIGHT[cards[index].card.rarity];
    if (!quiet) sounds.play('reveal', rarity);
    if (rank >= 1) burst([0, 12, 24, 44][rank], [colour, '#fff6dc', rank === 3 ? '#f4ba3e' : colour], {reach: [0, 190, 230, 290][rank], time: 900 + rank * 200});
    if (rank >= 2) ringEl.animate([{opacity: .9, transform: 'scale(1.02)'}, {opacity: 0, transform: 'scale(1.7)'}], {duration: 800, easing: 'ease-out', fill: 'forwards'});
    say = announce(cards[index]);
    if (!await wait(330)) return;
    busy = false;
  }
  function next() {
    if (phase !== 'turning' || busy) return;
    const index = turned.findIndex(value => !value);
    if (index < 0) showAll(); else void turn(index);
  }
  // «Snu alle», «Se alle kortene» and «Hopp over» all end here: every card face up, side by side.
  function showAll() {
    if (!results.length) return;
    run++; busy = false;
    if (left) sounds.play('reveal', bestRarity(results.map(row => row.id), catalogue));
    phase = 'grid'; turned = results.map(() => true); picked = best();
    say = cards.map(announce).join(' ');
    void tick().then(() => heading?.focus({preventScroll: true}));
  }
  let summary = $derived.by(() => { const fresh = results.filter(row => row.new).length, dust = results.reduce((sum, row) => sum + row.dust, 0); return [fresh ? `${fresh} ${fresh === 1 ? 'nytt kort' : 'nye kort'}` : 'Ingen nye kort', ...(dust ? [`${dust} støv`] : [])].join(' og '); });
</script>

<div class="opening" class:calm bind:this={root} role="dialog" aria-modal="true" aria-labelledby="opening-title" data-phase={phase} data-type={chest.type}>
  <div class="o-top">
    {#if phase === 'grid'}<button class="o-plain" onclick={() => ondone(chest.id)}>Ferdig</button>
    {:else if phase === 'closed'}<button class="o-plain" onclick={() => ondone('')}>Senere</button>
    {:else}<button class="o-plain" disabled={!results.length} onclick={showAll}>Hopp over</button>{/if}
    <button class="o-plain o-sound" aria-pressed={sound} aria-label="Lyd" onclick={() => onsound(!sound)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z"/>{#if sound}<path d="M15.5 9q2.2 3 0 6M18 6.5q4 5.5 0 11"/>{:else}<path d="m16 9.5 5 5m0-5-5 5"/>{/if}</svg></button>
  </div>

  <div class="o-stage" bind:this={stage}>
    {#if phase !== 'grid'}
      {#if !calm}<div class="o-rays" class:on={late} class:out={center >= 0 && turned[center] && cards[center].card.quiet} style:--light={light} aria-hidden="true"><i></i></div>{/if}
      <div class="o-words" class:gone={dealt}><p>{chest.label}</p><h1 id="opening-title" tabindex="-1" bind:this={heading}>{kind.label}</h1></div>
      <span class="o-shadow" class:gone={dealt} aria-hidden="true"></span>
      <button class="o-chest" class:gone={dealt} disabled={phase !== 'closed'} onclick={open} aria-label={`Åpne ${kind.label.toLowerCase()}n med ${kind.cards} kort`}>
        <span class="o-box" class:idle={phase === 'closed'} bind:this={chestEl}>
          <span class="o-layer o-inside" bind:this={insideEl}><ChestArt type={chest.type} layer="inside" /></span>
          {#if late}<span class="o-layer"><ChestArt type={chest.type} layer="mouth" /></span>{/if}
          <span class="o-layer"><ChestArt type={chest.type} layer="body" /></span>
          <span class="o-seam" bind:this={seamEl}></span>
          <span class="o-layer o-lid" bind:this={lidEl}><ChestArt type={chest.type} layer="lid" /></span>
          <span class="o-layer" bind:this={lockEl}><ChestArt type={chest.type} layer="lock" /></span>
        </span>
      </button>
      <span class="o-flash" bind:this={flashEl} aria-hidden="true"></span>
      <span class="o-ring" bind:this={ringEl} style:top={`${middle}px`} aria-hidden="true"></span>
      {#each cards as row, i (row.id)}
        <button class="o-card" class:front={i === center} data-card={i} style:transform={place(i)} style:transition-delay={dealt && phase !== 'turning' ? `${i * 95}ms` : '0ms'} style:z-index={i === center ? 20 : 10 + i} style:visibility={dealt ? 'visible' : 'hidden'}
          disabled={phase !== 'turning'} aria-label={turned[i] ? announce(row) : `Kort ${i + 1} av ${cards.length}, ikke snudd`} onclick={() => turn(i)}>
          <span class="flip" class:turned={turned[i]}><span class="side back"><CardBack /></span><span class="side front-side">{#if turned[i] || i === center}<CardFace card={row.card} {maps} setTitle={setTitle(row.card)} still={i !== center} />{/if}</span></span>
        </button>
      {/each}
      <div class="o-sparks" bind:this={sparks} aria-hidden="true"></div>
      {#if center >= 0 && turned[center]}{#key center}<div class="o-caption" style:top={`${middle + CARD.h * big / 2 + 14}px`}><p class="o-tag" data-new={cards[center].new}>{cards[center].new ? 'Nytt kort' : `Har fra før · ${cards[center].dust} støv`}</p><p>{cards[center].card.text}</p></div>{/key}{/if}
    {:else}
      <div class="o-grid-view">
        <p class="o-from">{chest.label}</p><h1 id="opening-title" tabindex="-1" bind:this={heading}>{left ? `${cards.length} kort. Trykk for å snu.` : summary}</h1>
        <div class="o-grid" data-count={cards.length}>
          {#each cards as row, i (row.id)}
            <button class="o-cell" class:picked={picked === i && turned[i]} aria-label={turned[i] ? announce(row) : `Kort ${i + 1} av ${cards.length}, ikke snudd`} aria-pressed={turned[i] ? picked === i : undefined} onclick={() => turn(i)}>
              <span class="o-cell-card" style:animation-delay={`${i * 70}ms`}>{#if turned[i]}<CardFace card={row.card} {maps} setTitle={setTitle(row.card)} />{:else}<CardBack />{/if}</span>
              <small>{turned[i] ? row.new ? 'Nytt' : `${row.dust} støv` : '\u00a0'}</small>
            </button>
          {/each}
        </div>
        {#if shown}<section class="o-read"><p class="o-kind">{KINDS[shown.card.kind].label} · {rarityLabel(shown.card.rarity)} · {setTitle(shown.card)}</p><h2>{shown.card.title}</h2><p>{shown.card.text}</p></section>{/if}
      </div>
    {/if}
  </div>

  <div class="o-actions">
    {#if problem}<p class="o-problem" role="alert">{problem}</p>{/if}
    {#if phase === 'closed'}<button class="o-go" onclick={open}>Åpne kisten</button>
    {:else if phase === 'turning'}
      <button class="o-go" disabled={busy} onclick={next}>{left ? center < 0 ? 'Snu det første kortet' : 'Snu neste kort' : 'Se alle kortene'}</button>
      {#if left > 1}<button class="o-plain" onclick={showAll}>Snu alle</button>{/if}
    {:else if phase === 'grid'}
      {#if left}<button class="o-go" onclick={showAll}>Snu alle</button>
      {:else}<button class="o-go" onclick={() => waiting ? onnext(chest.id) : ondone(chest.id)}>{waiting ? 'Åpne neste kiste' : 'Ferdig'}</button><button class="o-plain" onclick={() => ondone(chest.id, cards[picked]?.id || '')}>Se kortet i Samlingen</button>{/if}
    {/if}
  </div>
  <p class="sr-only" role="status" aria-live="polite">{say}</p>
</div>

<style>
  .opening{--o-ink:#fdf3dc;--o-soft:#d8cdb8;--o-go:#f4ba3e;--o-go-ink:#241f2b;position:fixed;z-index:40;inset:0;display:flex;flex-direction:column;padding:calc(6px + env(safe-area-inset-top)) 0 calc(10px + env(safe-area-inset-bottom));background:#17271d radial-gradient(circle at 50% 46%,#3d6248 0,#223a2a 32%,#17271d 56%);color:var(--o-ink);overflow:hidden;overscroll-behavior:contain;-webkit-user-select:none;user-select:none}
  :global([data-look="fun"]) .opening{background:#2b2145 radial-gradient(circle at 50% 46%,#6a55a8 0,#43347a 32%,#2b2145 56%)}
  :global([data-look="boring"]) .opening{--o-ink:var(--ink);--o-soft:var(--muted);--o-go:var(--accent);--o-go-ink:var(--accent-ink);background:var(--bg)}
  :global(html.chest-open){overflow:hidden}
  :global(html.chest-open body .feedback-trigger.feedback-trigger.feedback-trigger){position:fixed;z-index:45;color:#fdf3dc}
  :global(html.chest-open[data-look="fun"] body .feedback-trigger.feedback-trigger.feedback-trigger){color:var(--bar-ink)}
  :global(html.chest-open[data-look="boring"] body .feedback-trigger.feedback-trigger.feedback-trigger){color:var(--muted)}
  .o-top{position:relative;z-index:30;display:flex;align-items:center;gap:4px;flex:none;width:100%;max-width:480px;margin:0 auto;padding:0 60px 0 14px}
  .opening button{border-color:transparent;box-shadow:none}
  .o-plain{min-height:44px;padding:8px 10px;border:0;background:transparent;color:var(--o-ink);font-size:16px;font-weight:650}
  .o-sound{display:grid;place-items:center;width:44px;margin-left:auto;padding:0}
  .o-sound svg{width:24px;height:24px}
  .o-stage{position:relative;flex:1;min-height:0;width:100%;max-width:480px;margin:0 auto}
  .o-words{position:absolute;z-index:3;top:5%;left:20px;right:20px;text-align:center;transition:opacity .3s}
  .o-words p,.o-from{margin:0 0 4px;color:var(--o-soft);font-size:15px;font-weight:600}
  .opening h1{margin:0;color:var(--o-ink);font-size:34px;font-weight:700;outline:none}
  .gone{opacity:0;pointer-events:none}
  .o-chest.gone{opacity:1}

  .o-chest{position:absolute;z-index:2;left:50%;top:46%;width:264px;height:230px;margin:-110px 0 0 -132px;padding:0;background:none;opacity:1!important}
  .o-box{position:absolute;inset:0;transform-origin:50% 92%}
  .o-layer{position:absolute;inset:0}
  .o-inside{opacity:0;transform-origin:50% 48%}
  .o-lid{transform-origin:50% 48%}
  .o-seam{position:absolute;left:10%;right:10%;top:45.5%;height:5px;border-radius:3px;opacity:0;box-shadow:0 0 26px 9px #fff0b0b0}
  .o-shadow{position:absolute;left:50%;top:46%;width:222px;height:30px;margin:96px -111px;border-radius:50%;background:#00000055;transition:opacity .5s .4s}
  :global([data-look="boring"]) .o-shadow{display:none}
  .o-flash{position:absolute;z-index:4;left:50%;top:44%;width:620px;height:620px;margin:-310px;border-radius:50%;background:radial-gradient(circle,#fffbe8 0,#ffe9a8cc 28%,#ffe08a00 68%);opacity:0;pointer-events:none}
  .o-rays{position:absolute;z-index:0;left:50%;top:46%;width:900px;height:900px;margin:-450px;opacity:.3;transition:opacity .7s;pointer-events:none;-webkit-mask-image:radial-gradient(circle,#000 12%,transparent 46%);mask-image:radial-gradient(circle,#000 12%,transparent 46%)}
  .o-rays.on{opacity:.95}
  .o-rays.out{opacity:0}
  .o-rays i{position:absolute;inset:0;background:repeating-conic-gradient(var(--light) 0 9deg,transparent 9deg 24deg);opacity:.3}
  .o-ring{position:absolute;z-index:8;left:50%;width:340px;height:440px;margin:-220px -170px;border-radius:60px;background:radial-gradient(closest-side,currentColor 40%,transparent);opacity:0;pointer-events:none}
  .o-sparks{position:absolute;z-index:25;inset:0;pointer-events:none}

  .o-card{position:absolute;left:50%;top:0;width:232px;height:325px;min-height:0;margin-left:-116px;padding:0;border:0;background:none;opacity:1!important;perspective:1100px;transition:transform .55s cubic-bezier(.2,.9,.3,1.12);will-change:transform}
  .flip{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .5s cubic-bezier(.3,.1,.25,1)}
  .flip.turned{transform:rotateY(180deg)}
  .side{position:absolute;inset:0;-webkit-backface-visibility:hidden;backface-visibility:hidden}
  .front-side{transform:rotateY(180deg)}
  .o-caption{position:absolute;z-index:6;left:26px;right:26px;text-align:center}
  .o-caption p{margin:0;font-size:15px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:4;line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
  .o-caption .o-tag{display:block;width:fit-content;margin:0 auto 7px;padding:2px 11px;border-radius:7px;background:#ffffff24;font-size:13px;font-weight:700}
  .o-tag[data-new="true"]{background:var(--o-go);color:var(--o-go-ink)}

  .o-grid-view{position:absolute;inset:0;display:flex;flex-direction:column;padding:6px 18px 12px;overflow-y:auto;text-align:center;-webkit-overflow-scrolling:touch}
  .o-grid-view h1{font-size:26px}
  .o-grid{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 14px;margin:16px 0 14px}
  .o-cell{display:block;width:29%;max-width:118px;min-height:0;padding:0;background:none;color:var(--o-ink)}
  .o-grid[data-count="4"]{padding:0 62px}
  .o-grid[data-count="4"] .o-cell{width:42%}
  .o-cell-card{display:block;transition:transform .25s}
  .o-cell.picked .o-cell-card{transform:translateY(-5px) scale(1.05)}
  .o-cell small{display:block;margin-top:7px;font-size:12.5px;font-weight:700;color:var(--o-soft)}
  .o-cell.picked small{color:var(--o-go)}
  :global([data-look="boring"]) .o-cell.picked small{color:var(--ink);text-decoration:underline}
  .o-read{padding:13px 16px 14px;border-radius:14px;background:#00000038;text-align:left}
  .o-read h2{margin:0 0 4px;color:var(--o-ink);font-size:20px}
  .o-read p{margin:0;font-size:15px;line-height:1.45}
  .o-read .o-kind{margin-bottom:4px;color:var(--o-soft);font-size:12.5px;font-weight:650}
  :global([data-look="boring"]) .o-read{background:var(--surface-2)}

  .o-actions{position:relative;z-index:30;flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;max-width:480px;min-height:112px;margin:0 auto;padding:8px 20px 0}
  .o-go{width:100%;min-height:52px;border:0;border-radius:12px;background:var(--o-go);color:var(--o-go-ink);font-size:17px;font-weight:700}
  .o-go:disabled{opacity:.55}
  :global([data-look="fun"]) .opening .o-go{border:2px solid #1f1a2b;background:var(--orange);--o-go-ink:#1f1a2b;box-shadow:3px 3px 0 #1f1a2b}
  :global([data-look="fun"]) .opening .o-go:active:not(:disabled){transform:translate(2px,2px);box-shadow:1px 1px 0 #1f1a2b}
  .o-problem{margin:0 0 6px;font-size:14px;color:var(--o-ink)}

  @media(prefers-reduced-motion:no-preference){
    .opening:not(.calm) .o-rays i{animation:o-spin 60s linear infinite}
    .o-box.idle{animation:o-breathe 3.2s ease-in-out infinite}
    .opening:not(.calm) .o-cell-card{animation:o-turn .42s both cubic-bezier(.2,.8,.3,1.1)}
    .o-caption{animation:o-rise .35s both ease-out}
    @keyframes o-spin{to{transform:rotate(360deg)}}
    @keyframes o-breathe{0%,100%{transform:none}50%{transform:translateY(-5px) scale(1.012)}}
    @keyframes o-turn{from{opacity:0;transform:perspective(600px) rotateY(80deg) translateY(16px)}}
    @keyframes o-rise{from{opacity:0;transform:translateY(8px)}}
  }
  @media(prefers-reduced-motion:reduce){.o-card,.flip,.o-rays{transition:none}.o-cell-card{animation:o-fade .3s ease-out}@keyframes o-fade{from{opacity:0}}}
</style>
