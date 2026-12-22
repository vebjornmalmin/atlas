<script>
  // Topics in a list, each with where the learner stands.
  import {UNIT_STATUS} from '../progression.js';
  import {spanLabel} from './article.js';
  let {units, progress, library = null, showSubject = false, onopen} = $props();
</script>

<ul class="lx-topics">
  {#each units as unit (unit.id)}{@const row = progress.units.get(unit.id)}
    <li><button class="unit-row" data-status={row.status} onclick={() => onopen(unit.id)}>
      <span class="unit-dot" aria-hidden="true"></span>
      <span class="unit-text"><strong>{unit.title}</strong><small class="muted">{[showSubject ? library?.domains.get(unit.domainId)?.title : '', spanLabel(unit.years), row.status === 'new' ? '' : `${UNIT_STATUS[row.status].label}, ${row.correct} av ${row.total}`].filter(Boolean).join(' · ') || 'Ikke startet'}</small></span>
      <span aria-hidden="true">›</span></button></li>
  {/each}
</ul>
