<script>
  // The standing, and the three others: how they play and how often they are right. Nothing about them is hidden.
  import Mark from './Mark.svelte';
  import {regionById} from './lands.js';
  import {ME, RULES, incomeOf, nameOf, standing} from './engine.js';
  import {RIVALS, chanceOf} from './rivals.js';
  import {books, list} from './sides.js';
  let {run} = $props();
  let table = $derived(standing(run));
  const percent = value => `${Math.round(value * 100)}\u00a0%`;
</script>

<table>
  <thead><tr><th scope="col"><span class="sr-only">Hvem</span></th><th scope="col">Land</th><th scope="col">Poeng</th><th scope="col">Bøker</th></tr></thead>
  <tbody>{#each table as row (row.side)}<tr class:me={row.side === ME}><th scope="row"><Mark side={row.side} size={20} /> {nameOf(row.side)}{#if row.regions.length}<small>Hele {list(row.regions.map(id => regionById(id).name))}</small>{/if}</th><td>{row.lands}</td><td><strong>{row.points}</strong></td><td>{run.purses[row.side]}</td></tr>{/each}</tbody>
</table>
<p>Runde {run.round} av {RULES.rounds}. Du får {books(incomeOf(run, ME))} i neste runde. Den som først har {RULES.half} land, vinner med en gang. Ellers vinner den med flest poeng når runde {RULES.rounds} er over. Står det likt på topp, vinner du.</p>
<h3>De andre</h3>
<ul>{#each RIVALS as rival (rival.id)}<li><Mark side={rival.id} size={22} /><span><strong>{rival.name}</strong> {rival.about}</span></li>{/each}</ul>
<p>På trinn {run.step} svarer de riktig på {percent(chanceOf({step: run.step}))} av de vanlige spørsmålene og {percent(chanceOf({step: run.step, hard: true}))} av de harde, og på {percent(chanceOf({step: run.step, helped: true}))} av de vanlige når de har et land som hjelper i faget. De følger de samme reglene som du.</p>

<style>
  table{width:100%;border-collapse:collapse;font-size:16px;font-variant-numeric:tabular-nums}
  th,td{padding:10px 4px;border-bottom:1px solid var(--line);text-align:right;vertical-align:top}
  th:first-child{text-align:left;font-weight:600}
  td{padding-left:12px;white-space:nowrap}
  thead th{padding:4px;color:var(--muted);font-size:13px;font-weight:600}
  .me th{font-weight:800}
  tbody small{display:block;padding-left:26px;color:var(--muted);font-size:13px;font-weight:500}
  p{margin:12px 0;font-size:15px;line-height:1.48}
  h3{margin:18px 0 8px;font-size:16px}
  ul{margin:0;padding:0;list-style:none}
  li{display:flex;gap:12px;margin-bottom:10px;font-size:15px;line-height:1.45}
</style>
