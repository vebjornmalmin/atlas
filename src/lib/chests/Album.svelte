<script>
  // Samlingen: every card there is, in sets by subject. Missing cards show their place and a hint, never their name.
  import {tick} from 'svelte';
  import CardFace from './CardFace.svelte';
  import CardBack from './CardBack.svelte';
  import Notice from './Notice.svelte';
  import {setArt} from './motifs.js';
  import {KINDS, RARITIES, cardHint, rarityLabel} from './catalogue.js';
  import {ANSWERS_PER_CHEST, CHESTS, DAY_MILESTONES, DUST, GUARANTEE, priceOf} from './rules.js';
  import {collectionProgress} from './record.js';
  // place = {set, card}: where the learner is, kept by the page so closing the app returns here.
  let {record, catalogue, maps = [], sources = [], place = $bindable({set: '', card: ''}), testFor, busy = false, onopen, onsee, onexchange, ontopic, onentity, ontest} = $props();
  let progress = $derived(collectionProgress(record, catalogue));
  let owned = $derived(record?.owned || {});
  let card = $derived(catalogue.byId.get(place.card) || null);
  let set = $derived(catalogue.setById.get(place.set) || null);
  let filter = $state('alle');
  let confirming = $state(false);
  let latest = $derived(Object.entries(owned).filter(([id]) => catalogue.byId.has(id)).sort((a, b) => b[1].at.localeCompare(a[1].at)).slice(0, 8).map(([id]) => catalogue.byId.get(id)));
  let visible = $derived(set ? set.cards.filter(item => filter === 'alle' || (filter === 'har') === Boolean(owned[item.id])) : []);
  let related = $derived(card ? card.related.map(id => catalogue.byId.get(id)).sort((a, b) => Number(Boolean(owned[b.id])) - Number(Boolean(owned[a.id])) || b.connections - a.connections).slice(0, 12) : []);
  const setTitle = item => catalogue.setById.get(item.set)?.title || '';
  const rowOf = id => progress.sets.find(row => row.id === id);
  // The way back: from a card to the set or the front page it was opened from, and to the same spot there.
  let trail = [];
  async function go(next) { trail.push({place: {...place}, y: window.scrollY}); place = {set: '', card: '', ...next}; confirming = false; await tick(); window.scrollTo(0, 0); }
  async function back() { const from = trail.pop(); place = from?.place || {set: card ? card.set : '', card: ''}; confirming = false; await tick(); window.scrollTo(0, from?.y || 0); }
  $effect(() => { if (card && owned[card.id]?.seen === false) onsee([card.id]); });
  const GROUPS = [['fag', 'Fag'], ['land', 'Verdens land']];
</script>

<div class="al">
  {#if card}
    {@const have = owned[card.id]}
    <button class="quiet back-button" onclick={back}>← {trail.at(-1)?.place.card ? 'Forrige kort' : trail.at(-1) && !trail.at(-1).place.set ? 'Samlingen' : setTitle(card)}</button>
    {#if have}
      <div class="al-hero"><CardFace {card} {maps} setTitle={setTitle(card)} /></div>
      <p class="eyebrow">{KINDS[card.kind].label} · {rarityLabel(card.rarity)}</p>
      <h1 class="al-title">{card.title}</h1>
      {#if card.original}<p class="muted">Originaltittel: {card.original}</p>{/if}
      <p class="al-body">{card.text}</p>
      {#if card.question}<p class="al-body"><strong>Spørsmålet det stiller:</strong> {card.question}</p>{/if}
      {#if card.points?.length}<h2 class="s-label">Dette skal sitte</h2><ul class="al-points">{#each card.points as point}<li>{point}</li>{/each}</ul>{/if}
      <div class="al-actions">
        {#if testFor(card)}<button class="primary" disabled={busy} onclick={() => ontest(card)}>{testFor(card)}</button>{/if}
        {#if card.unitId}<button class="secondary" onclick={() => ontopic(card.unitId)}>Åpne emnet</button>{:else}<button class="secondary" onclick={() => onentity(card.id)}>Åpne i Atlas</button>{/if}
      </div>
      <p class="al-why">{card.connections} {card.connections === 1 ? 'forbindelse' : 'forbindelser'} i Atlas{card.art ? '. Malerier som kan vises, er alltid minst Epos' : `. Derfor er kortet ${rarityLabel(card.rarity)}`}.{have.n > 1 ? ` Du har fått det ${have.n} ganger.` : ''}</p>
      {#if related.length}<h2 class="s-label">Henger sammen med</h2>
        <div class="al-strip">{#each related as other (other.id)}<button class="al-cell" aria-label={owned[other.id] ? other.title : `Kort du mangler: ${KINDS[other.kind].one}`} onclick={() => go({card: other.id})}>{#if owned[other.id]}<CardFace card={other} {maps} still />{:else}<CardBack missing /><span class="al-missing">{KINDS[other.kind].label}</span>{/if}</button>{/each}</div>{/if}
      <details class="al-sources"><summary>Kilder</summary>{#each card.sourceIds.slice(0, 8) as id}{@const source = sources.find(item => item.id === id)}{#if source}<p><a class="source-link" href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a></p>{/if}{/each}</details>
    {:else}
      <div class="al-hero small"><CardBack missing /></div>
      <p class="eyebrow">{KINDS[card.kind].label} · {rarityLabel(card.rarity)}</p>
      <h1 class="al-title">Et kort du mangler</h1>
      <p class="al-body">{cardHint(card, catalogue)}</p>
      <div class="al-swap">
        <p><strong>Bytt støv mot kortet</strong><br>Det koster {priceOf(card.rarity)} støv. Du har {record?.dust || 0}.</p>
        {#if (record?.dust || 0) >= priceOf(card.rarity)}
          {#if confirming}<button class="primary" disabled={busy} onclick={async () => { confirming = false; await onexchange(card.id); }}>Ja, bytt {priceOf(card.rarity)} støv</button><button class="quiet" onclick={() => confirming = false}>Avbryt</button>
          {:else}<button class="secondary" onclick={() => confirming = true}>Bytt mot kortet</button>{/if}
        {/if}
      </div>
    {/if}
  {:else if set}
    {@const row = rowOf(set.id)}
    <button class="quiet back-button" onclick={back}>← Samlingen</button>
    <h1 class="al-title">{set.title}</h1>
    <p class="muted">{row.have} av {row.total} kort{row.have === row.total ? '. Settet er komplett.' : ''}</p>
    <div class="al-bar" role="progressbar" aria-label={`Kort i ${set.title}`} aria-valuemin="0" aria-valuemax={row.total} aria-valuenow={row.have}><span style={`width:${100 * row.have / row.total}%`}></span></div>
    <div class="al-filter" role="group" aria-label="Vis kort">{#each [['alle', 'Alle'], ['har', 'Har'], ['mangler', 'Mangler']] as [id, label]}<button aria-pressed={filter === id} onclick={() => filter = id}>{label}</button>{/each}</div>
    <div class="al-grid">
      {#each visible as item (item.id)}
        {@const have = owned[item.id]}
        <button class="al-cell" aria-label={have ? `${item.title}, ${rarityLabel(item.rarity)}${have.seen === false ? ', nytt' : ''}` : `Kort du mangler: ${KINDS[item.kind].one}, ${rarityLabel(item.rarity)}`} onclick={() => go({set: set.id, card: item.id})}>
          {#if have}<CardFace card={item} {maps} still />{#if have.seen === false}<span class="al-new">Nytt</span>{/if}
          {:else}<CardBack missing /><span class="al-missing">{KINDS[item.kind].label}<br>{rarityLabel(item.rarity)}</span>{/if}
        </button>
      {:else}<p class="muted al-none">{filter === 'har' ? 'Du har ingen kort i dette settet ennå.' : 'Du mangler ingen kort her.'}</p>{/each}
    </div>
  {:else}
    <Notice {record} {onopen} />
    <div class="al-head"><div><strong>{progress.have}</strong><span>av {progress.total} kort</span></div><div><strong>{record?.dust || 0}</strong><span>støv å bytte med</span></div></div>
    {#if latest.length}<h2 class="s-label">Sist funnet</h2>
      <div class="al-strip">{#each latest as item (item.id)}<button class="al-cell" aria-label={item.title} onclick={() => go({card: item.id})}><CardFace card={item} {maps} still />{#if owned[item.id].seen === false}<span class="al-new">Nytt</span>{/if}</button>{/each}</div>
    {:else}<p class="al-body">Her samler du kort om emnene, menneskene, verkene og landene i Atlas. Kortene ligger i kister, og kistene får du når du lærer. Dagens økt gir den første.</p>{/if}
    {#each GROUPS as [group, title]}
      <h2 class="s-label">{title}</h2>
      <div class="t-rows">{#each progress.sets.filter(row => row.group === group) as row (row.id)}
        <button class="t-row al-set" onclick={() => { filter = 'alle'; go({set: row.id}); }}>
          <span class="al-thumb" class:none={!row.have}><svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{@html setArt(row.id)}</svg></span>
          <span class="t-row-text"><strong>{row.title}</strong><small>{row.have === row.total ? `Komplett · ${row.total} kort` : `${row.have} av ${row.total} kort`}{row.fresh ? ` · ${row.fresh} ${row.fresh === 1 ? 'nytt' : 'nye'}` : ''}</small><span class="al-bar small" aria-hidden="true"><span style={`width:${100 * row.have / row.total}%`}></span></span></span>
          <svg class="s-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg>
        </button>{/each}</div>
    {/each}
    {#if progress.retired.length}<h2 class="s-label">Ikke lenger i Atlas</h2><p class="muted">Du beholder disse kortene, men de teller ikke med: {progress.retired.map(item => item.title || 'uten navn').join(', ')}.</p>{/if}
    <details class="al-rules"><summary>Slik virker kistene</summary>
      <h3>Slik får du en kiste</h3>
      <ul>
        <li><strong>Dagens økt.</strong> Under 8 spørsmål gir en trekiste, 8 til 14 en sølvkiste og 15 eller flere en gullkiste. Et ekstra kapittel samme dag gir en trekiste.</li>
        <li><strong>Et emne sitter.</strong> Når grunnlaget sitter, får du en sølvkiste fra faget, med emnets eget kort. Når emnet sitter godt, får du en gullkiste.</li>
        <li><strong>Riktige svar.</strong> Hvert {ANSWERS_PER_CHEST}. riktige svar uten hjelp gir en trekiste, uansett hvilken quiz du tar.</li>
        <li><strong>Dager med øving.</strong> {DAY_MILESTONES.join(', ')} dager gir en stjernekiste, og så hver 50. dag. Dagene trenger ikke komme på rad, så en fridag koster ingenting.</li>
        <li><strong>Spill.</strong> Første gang du fullfører et trinn i et spill, får du en trekiste. Spill gir høyst én kiste om dagen. Vinner du mer, kommer neste kiste dagen etter.</li>
      </ul>
      <p>Kister kan ikke kjøpes, og de går ikke ut på dato.</p>
      <h3>Sjansen for hvert kort</h3>
      <table><thead><tr><th scope="col">Kiste</th>{#each RARITIES as rarity}<th scope="col">{rarity.label}</th>{/each}</tr></thead><tbody>{#each Object.values(CHESTS) as kind}<tr><th scope="row">{kind.label}<small>{kind.cards} kort</small></th>{#each RARITIES as rarity}<td>{kind.odds[rarity.id]} %</td>{/each}</tr>{/each}</tbody></table>
      <p>I en stjernekiste er minst ett kort Epos eller bedre. Du får aldri mer enn {GUARANTEE.epos - 1} kort på rad uten minst Epos, og aldri mer enn {GUARANTEE.legende - 1} uten Legende. Kort du mangler, og fag du har øvd på de siste to ukene, trekkes oftere. Innholdet bestemmes når du får kisten, ikke når du åpner den.</p>
      <h3>Hva gjør et kort sjeldent?</h3>
      <p>Antall forbindelser i Atlas, sammenlignet med kort av samme slag. For et emne teller emnene det bygger på og alle som bygger videre på det. De 4 % med flest forbindelser er Legende, de neste 11 % Epos og de neste 25 % Sjelden. Resten er Vanlig. Maleriene Atlas kan vise, er minst Epos.</p>
      <p>Du har {progress.rarities.map(row => `${row.have} av ${row.total} ${row.label}`).join(', ')}.</p>
      <h3>Støv</h3>
      <p>Får du et kort du har fra før, blir det til støv: {RARITIES.map(rarity => `${rarity.label} ${DUST[rarity.id]}`).join(', ')}. Støvet kan du bytte mot et kort du mangler: trykk på den tomme plassen. Prisen er fem ganger så høy: {RARITIES.map(rarity => `${rarity.label} ${priceOf(rarity.id)}`).join(', ')}.</p>
      <p>Kister og kort kan slås av under Deg → Innstillinger. Samlingen beholdes.</p>
    </details>
  {/if}
</div>

<style>
  .al{padding-top:14px}
  .al-title{margin:0 0 8px}
  .al-body{font-size:16.5px;line-height:1.55}
  .al-hero{width:min(66%,250px);margin:6px auto 20px}
  .al-hero.small{width:min(42%,164px)}
  .al-actions{display:grid;gap:10px;margin:16px 0 12px}
  .al-actions .secondary{width:100%}
  .al-why{color:var(--muted);font-size:13px}
  .al-points{margin:8px 0 0}
  .al-points li{margin-bottom:6px}
  .al-head{display:grid;grid-template-columns:1fr 1fr;gap:0;margin:0 0 18px;border:1px solid var(--line);border-radius:var(--r-m);background:var(--surface);overflow:hidden}
  .al-head div{padding:10px 14px}
  .al-head div+div{border-left:1px solid var(--line)}
  .al-head strong{display:block;font-family:var(--serif);font-size:30px;font-weight:500;line-height:1.15;font-variant-numeric:tabular-nums}
  .al-head span{color:var(--muted);font-size:13px}
  .al-strip{display:flex;gap:12px;margin:8px calc(var(--gutter)*-1) 20px;padding:4px var(--gutter) 10px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
  .al-strip::-webkit-scrollbar{display:none}
  .al-strip .al-cell{flex:0 0 104px}
  .al-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 12px;margin:14px 0 8px}
  .al .al-cell{position:relative;display:block;width:100%;min-height:0;padding:0;border:0;border-radius:8px;background:none;box-shadow:none;color:var(--ink)}
  .al-grid .al-cell{content-visibility:auto;contain-intrinsic-size:110px 154px}
  .al-missing{position:absolute;left:4px;right:4px;bottom:12%;color:var(--muted);font-size:11.5px;font-weight:600;line-height:1.3;text-align:center}
  .al-new{position:absolute;top:-1px;right:-1px;padding:2px 7px;border-radius:7px;background:#f4ba3e;color:#241f2b;font-size:11px;font-weight:750;line-height:1.35;border:1.5px solid #241f2b}
  .al-none{grid-column:1/-1}
  .al-filter{display:flex;gap:8px;margin-top:14px}
  .al-filter button{min-height:44px;padding:8px 15px;border:1px solid var(--line-strong);border-radius:8px;background:transparent;color:var(--ink);font-size:14px}
  .al-filter button[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:var(--bg)}
  .al-set .t-row-text{flex:1;min-width:0}
  .al-thumb{flex:none;width:58px;height:44px;border-radius:7px;overflow:hidden;border:1.5px solid #241f2b}
  .al-thumb svg{width:100%;height:100%}
  .al-thumb.none{filter:grayscale(1);opacity:.6}
  .al-bar{display:block;height:8px;border-radius:4px;background:var(--surface-2);overflow:hidden}
  .al-bar.small{height:5px;margin-top:6px}
  .al-bar span{display:block;height:100%;background:var(--accent)}
  .al-swap{margin:18px 0;padding:14px;border:1px solid var(--line);border-radius:var(--r-m);background:var(--surface)}
  .al-swap button{width:100%}
  .al-sources,.al-rules{margin:18px 0}
  .al-rules summary,.al-sources summary{min-height:44px;padding:11px 0;font-weight:650}
  .al-rules h3{margin:18px 0 6px}
  .al-rules li{margin-bottom:8px}
  .al-rules table{width:100%;border-collapse:collapse;font-size:13px}
  .al-rules th,.al-rules td{padding:8px 2px;border-bottom:1px solid var(--line);text-align:right;font-variant-numeric:tabular-nums;font-weight:500}
  .al-rules th:first-child{text-align:left;font-weight:650}
  .al-rules th small{display:block;color:var(--muted);font-weight:400}
  .al-rules table+p{margin-top:12px}
  :global([data-look="fun"]) .al-head{border:2px solid var(--edge)}
  :global([data-look="fun"]) .al-head div+div{border-left:2px solid var(--edge)}
  :global([data-look="fun"]) .al-swap{border:2px solid var(--edge);box-shadow:var(--shadow)}
  :global([data-look="fun"]) .al-filter button{border:2px solid var(--edge);background:var(--surface)}
  :global([data-look="fun"]) .al-filter button[aria-pressed="true"]{background:var(--yellow);border-color:var(--edge);color:var(--bar-ink)}
  :global([data-look="fun"]) .al-bar{border:1.5px solid var(--edge);background:var(--track)}
  :global([data-look="fun"]) .al-bar.small{height:8px}
  :global([data-look="fun"]) .al-bar span{background:var(--orange)}
  :global([data-look="boring"]) .al-thumb{filter:grayscale(1)}
  :global([data-look="boring"]) .al-new{background:#fff;color:#000;border:1px solid #333}
</style>
