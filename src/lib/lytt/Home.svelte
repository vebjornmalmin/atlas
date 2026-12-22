<script>
  import Speed from './Speed.svelte';
  import Voiceless from './Voiceless.svelte';
  import {PAUSES, ROUND_SIZES} from './questions.js';
  import {minutesFor, wordsIn} from './parts.js';
  import {topicOf} from './script.js';
  import {placeOf} from './record.js';
  import {voiceLabel} from './voices.js';
  let {data, record, units = [], voice = null, voices = [], voicesReady = false, problem = '', canSpeak = true, met = false, onread, onround, onresume, ondrop, onchoose, ontry} = $props();
  let topics = $derived(units.map(id => topicOf(data, id)).filter(Boolean)), minutes = $derived(minutesFor(topics.reduce((sum, topic) => sum + wordsIn(topic), 0)));
  let all = $derived(topics.map(topic => topic.id)), started = $derived(placeOf(record, all.join('+')));
  // The day's topics have their own place below, so they are not offered twice.
  let current = $derived(record.current && record.current.ids.join('+') !== all.join('+') ? record.current : null), place = $derived(current ? placeOf(record, current.ids.join('+')) : null);
  let source = $state('');
  let chosen = $derived(source || (met ? 'met' : topics.length ? 'today' : 'all'));
  const share = item => item?.lines ? `${Math.min(99, Math.round(100 * item.line / item.lines))} % hørt` : '';
  function start() {
    const domain = data.curriculum.domains.find(item => item.id === chosen);
    onround(chosen === 'met' ? {source: {met: true}, title: 'Det du har øvd på'} : chosen === 'today' ? {source: {units}, title: 'Dagens emner'} : domain ? {source: {domainId: domain.id}, title: domain.title} : {source: {}, title: 'Litt av alt'});
  }
</script>

<div class="ly-home">
  <p class="ly-lead">Atlas leser for deg, eller spør deg, mens du går eller har hendene fulle.</p>
  {#if problem}<p class="ly-note" role="status">{problem}</p>{/if}
  {#if voicesReady && !voice}<Voiceless {canSpeak} />{/if}

  {#if record.round}<section class="ly-card"><p class="eyebrow">Påbegynt runde</p><h2>{record.round.title}</h2><p>Spørsmål {record.round.index + 1} av {record.round.ids.length}</p><button class="primary" disabled={!voice} onclick={onresume}>Fortsett runden</button><button class="quiet" onclick={ondrop}>Avslutt den</button></section>{/if}
  {#if current}<section class="ly-card"><p class="eyebrow">Påbegynt tekst</p><h2>{current.title}</h2>{#if share(place)}<p>{share(place)}</p>{/if}<button class="primary" disabled={!voice} onclick={() => onread(current.ids)}>Fortsett å lytte</button></section>{/if}

  {#if topics.length}<section class="ly-part"><h2>{topics.length > 1 ? 'Dagens emner' : 'Dagens emne'}</h2><p>{topics.map(topic => topic.title).join(' · ')}. Omtrent {minutes} min.</p>
    <button class={record.round || current ? 'secondary' : 'primary'} disabled={!voice} onclick={() => onread(all)}>{started && !started.done ? `Fortsett · ${share(started)}` : 'Få dem lest opp'}</button></section>{/if}

  <section class="ly-part"><h2>Spørsmål på øret</h2><p>Du hører spørsmålet, får tid til å tenke, og så kommer svaret. Trykk om du kunne det, eller la være.</p>
    <label class="ly-field">Spørsmål fra<select class="select" value={chosen} onchange={event => source = event.currentTarget.value}>{#if met}<option value="met">Det du har øvd på</option>{/if}{#if topics.length}<option value="today">Dagens emner</option>{/if}<option value="all">Litt av alt</option><optgroup label="Fagområder">{#each data.curriculum?.domains || [] as domain}<option value={domain.id}>{domain.title}</option>{/each}</optgroup></select></label>
    <p class="ly-label" id="ly-size">Antall</p><div class="ly-choices" role="group" aria-labelledby="ly-size">{#each ROUND_SIZES as size}<button aria-pressed={record.choices.size === size} onclick={() => onchoose({size})}>{size}</button>{/each}</div>
    <p class="ly-label" id="ly-pause">Tid til å tenke</p><div class="ly-choices" role="group" aria-labelledby="ly-pause">{#each PAUSES as pause}<button aria-pressed={record.choices.pause === pause.seconds} aria-label={`${pause.seconds} sekunder`} onclick={() => onchoose({pause: pause.seconds})}>{pause.label}</button>{/each}</div>
    <p class="ly-small">Spørsmål der du skal forklare noe, får dobbelt så lang tid.</p>
    <button class="secondary" disabled={!voice} onclick={start}>Start en runde</button>
    <p class="ly-small">Det du svarer her, endrer ikke når kortene kommer tilbake, for å kjenne igjen et svar du hører er lettere enn å finne det selv.</p></section>

  <section class="ly-part"><h2>Stemmen</h2>
    {#if voice}{#if voices.length > 1}<label class="ly-field">Stemme<select class="select" value={voice.voiceURI} onchange={event => onchoose({voice: event.currentTarget.value})}>{#each voices as item (item.voiceURI)}<option value={item.voiceURI}>{voiceLabel(item)}</option>{/each}</select></label>{:else}<p>{voiceLabel(voice)}, telefonens norske stemme.</p>{/if}{/if}
    <p class="ly-label">Fart</p><Speed value={record.choices.speed} onchange={speed => onchoose({speed})} />
    <button class="secondary" disabled={!voice} onclick={ontry}>Hør stemmen</button></section>

  <section class="ly-part ly-facts"><h2>Godt å vite</h2><ul>
    <li><strong>Atlas holder skjermen på</strong> mens noe leses, for telefonen kan stoppe stemmen når skjermen er låst eller en annen app er åpen. Skjer det, venter Atlas på samme sted, og du trykker på Fortsett.</li>
    <li>«Mørk skjerm» sparer batteri og blender ikke. Den har store knapper og en lås mot trykk i lomma.</li>
    <li>Knappene på øreproppene og låseskjermen styrer ikke opplesingen. Bruk skjermen.</li>
    <li>Musikk og podkaster dempes mens stemmen snakker, og kan stoppe.</li>
    <li>Hører du ingenting, slå av lydløs og skru opp lyden mens stemmen leser.</li>
    <li>Atlas kan bare bruke stemmene iPhone gir til nettapper. Finere stemmer du har lastet ned, er ofte ikke med. Utenlandske navn leses på norsk og kan høres rare ut.</li></ul></section>
</div>
