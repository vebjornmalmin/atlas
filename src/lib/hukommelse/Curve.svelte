<script>
  // Cards met and cards remembered over time, on one scale from zero. The dashed part is what is left if nothing is
  // repeated. A finger on the drawing reads one day, and the reading stays when it is lifted; the same numbers stand in the table under it.
  import {shortDate} from './wording.js';
  let {points, now} = $props();
  const W = 360, H = 168, RIGHT = 8, TOP = 8, BOTTOM = 22;
  let picked = $state(-1);
  let current = $derived(points.findIndex(point => point.at === now)), index = $derived(picked < 0 ? current : picked), point = $derived(points[index]);
  let top = $derived.by(() => { const max = Math.max(...points.map(row => row.met), 1), step = 10 ** Math.floor(Math.log10(max)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(n => n * step).find(n => n >= max) || max; });
  let LEFT = $derived(top >= 1000 ? 38 : 30);
  const x = at => LEFT + (W - LEFT - RIGHT) * (at - points[0].at) / (points.at(-1).at - points[0].at);
  const y = value => TOP + (H - TOP - BOTTOM) * (1 - value / top);
  const line = (rows, field) => rows.map((row, i) => `${i ? 'L' : 'M'}${x(row.at).toFixed(1)} ${y(row[field]).toFixed(1)}`).join('');
  let past = $derived(points.filter(row => !row.ahead)), ahead = $derived(points.filter(row => row.ahead || row.at === now));
  function read(event) {
    const box = event.currentTarget.getBoundingClientRect(), at = points[0].at + ((event.clientX - box.left) * W / box.width - LEFT) / (W - LEFT - RIGHT) * (points.at(-1).at - points[0].at);
    picked = points.reduce((best, row, i) => Math.abs(row.at - at) < Math.abs(points[best].at - at) ? i : best, 0);
  }
  let rows = $derived([0, .25, .5, .75].map(share => past[Math.floor(share * (past.length - 1))]).concat(points[current], ahead.at(-1)).filter((row, i, all) => row && all.indexOf(row) === i));
</script>

<figure class="mem-curve">
  <p class="mem-read" aria-live="off">{#if picked < 0}Trykk på eller dra over kurven for å lese av en dag.{:else}<strong>{index === current ? 'Nå' : shortDate(point.at)}</strong> {Math.round(point.held)} av {point.met} kort{point.ahead ? ', hvis du ikke repeterer' : ''}{/if}</p>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Kurve over kort du har møtt og kort Atlas tror du husker. Nå ${Math.round(points[current].held)} av ${points[current].met}. Om fire uker uten repetisjon ${Math.round(points.at(-1).held)}.`} onpointerdown={read} onpointermove={read} onpointerleave={event => { if (event.pointerType === 'mouse') picked = -1; }}>
    {#each [0, top / 2, top] as value (value)}<line class="grid" x1={LEFT} x2={W - RIGHT} y1={y(value)} y2={y(value)} /><text x={LEFT - 6} y={y(value) + 4} text-anchor="end">{Number.isInteger(value) ? value : ''}</text>{/each}
    <path class="area" d={`${line(past, 'held')}L${x(now).toFixed(1)} ${y(0)}L${x(past[0].at).toFixed(1)} ${y(0)}Z`} />
    <path class="met" d={line(past, 'met')} />
    <path class="held" d={line(past, 'held')} />
    <path class="held ahead" d={line(ahead, 'held')} />
    <line class="mark" x1={x(point.at)} x2={x(point.at)} y1={TOP} y2={H - BOTTOM} />
    <circle class="dot" cx={x(point.at)} cy={y(point.held)} r="4.5" />
    <text x={LEFT} y={H - 6}>{shortDate(points[0].at)}</text><text x={x(now)} y={H - 6} text-anchor="middle">nå</text><text x={W - RIGHT} y={H - 6} text-anchor="end">om 4 uker</text>
  </svg>
  <figcaption class="mem-legend"><span><i class="held"></i>Husket, anslag</span><span><i class="met"></i>Møtt</span><span><i class="ahead"></i>Uten repetisjon</span></figcaption>
  <details class="s-disclosure"><summary>Tallene i kurven</summary><table class="mem-table"><thead><tr><th scope="col">Dag</th><th scope="col">Møtt</th><th scope="col">Husket</th></tr></thead><tbody>{#each rows as row (row.at)}<tr><th scope="row">{row.at === now ? 'Nå' : shortDate(row.at)}{row.ahead ? ', uten repetisjon' : ''}</th><td>{row.met}</td><td>{Math.round(row.held)}</td></tr>{/each}</tbody></table></details>
</figure>
