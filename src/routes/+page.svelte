<script>
  import {learningCoverage,evidenceOverview} from '../lib/learning-coverage.js';
  import { onMount, tick } from 'svelte';
  import {attachKnowledge,schedulingKey,legacyFactKey,evidenceKind} from '../lib/knowledge-model.js';
  import {selectLearningPath,selectConnectedSession,objectiveStatus,safeLearningQueue} from '../lib/connected-learning.js';
  import {backLabel,emptyTrail,goBack,openPage,topPage} from '../lib/leksikon/place.js';
  import {openQuestions,waitingQuestion} from '../lib/leksikon/guard.js';
  import {gateStatus} from '../lib/gate/status.js';
  import GateLine from '../lib/gate/TodayLine.svelte';
  import {todaysUnits} from '../lib/lytt/today.js';
  import {sourceQueries,loadSourceContent,mergeSourceContent,downloadSourceImage} from '../lib/source-loading.js';
  import StructuredQuiz from '../lib/StructuredQuiz.svelte';
  import PanZoomMap from '../lib/PanZoomMap.svelte';
  import SortableList from '../lib/SortableList.svelte';
  import {pathBounds,unionBox} from '../lib/map-view.js';
  import {LEVELS,AXES,levelName,estimateVariants,timelineTargets,FAMILIAR_ISO3,preferredLevel,levelFromDepth,profileSummary,axisInsights} from '../lib/levels.js';
  import StorySpine from '../lib/StorySpine.svelte';
  import {chapterFor,yearSpan,weavePerspectives,simultaneityTargets,PERSPECTIVE_REASON,perspectiveLabel} from '../lib/story.js';
  import {buildDailySession,buildUnitReview,curriculumProgress,focusUnit,focusedUnits,gradeAnswer,knownNameSet,isLessonEntry,practiceStreak,UNIT_STATUS} from '../lib/progression.js';
  import {STEP_LABELS,formatYear} from '../lib/core-curriculum.js';
  import {FORMAT_CHOICES,WORLD_FORMAT_CHOICES,STRUCTURED_MODES,buildFormatTargets,gradeStructured,structuredReady} from '../lib/quiz-formats.js';
  import WorldExplorer from '../lib/WorldExplorer.svelte';
  import {buildWorldGraph,relevanceScores,DEFAULT_RELEVANCE} from '../lib/world-graph.js';
  import Flag from '../lib/Flag.svelte';
  import {buildWorldTargets} from '../lib/world-exercises.js';
  import {buildThemeTargets} from '../lib/listening/theme-exercises.js';
  import {buildListeningTargets} from '../lib/listening/exercises.js';
  import {buildDistanceTargets} from '../lib/time-distance.js';
  import {TIME_ANCHORS} from '../../knowledge-build/time-anchors.mjs';
  import {advanceSession,nextActionNote,retryTargets} from '../lib/repetition.js';
  import {progressDetails,sessionOutcome,selfApprovals} from '../lib/progress.js';
  import {assessTargets} from '../lib/difficulty.js';
  import {APP_VERSION,APP_CHECK_INTERVAL,OFFLINE_HEADER,createAppUpdateChecker} from '../lib/app-updates.js';
  import {foundationTargets} from '../lib/foundations.js';
  import {factKey,learningStage,quizProgress,overviewBounds,effectiveRating} from '../lib/journey.js';
  import {saveJournal,readJournal,questionDraft,restoreDraft,dropRetired,openSessions,isDaily,sameDay,lastActivity,doneLabel,dailyDoneToday,sessionMix,DAILY_TITLE} from '../lib/session-journal.js';
  import {RECORD_ID as MEMORY_ID,countsAsReview,givenAnswer,hooksFor,seenLately} from '../lib/hukommelse/rule.js';
  import {hintSteps,removesOption,removedOption} from '../lib/hints.js';
  import Feedback from '../lib/Feedback.svelte';
  import QuizOff from '../lib/quizoff/QuizOff.svelte';
  import {STORAGE_KEY as QUIZOFF_KEY} from '../lib/quizoff/client.js';
  import {INVITE_PARAM,codeFromUrl,withoutInvite} from '../lib/quizoff/invite.js';
  import {answerPresentation,contextualExplanation,questionSupport} from '../lib/presentation.js';
  import { openDatabase, all, get, put, installPackage, recordReview, logEvent, clearLogs, transaction, readPersonal, setRoomMaker, isQuotaError, isConnectionError } from '../lib/storage.js';
  import { createSafety, reinstallLibrary, SafetyStop } from '../lib/safety/safety.js';
  import { sortRecords, readPreferences } from '../lib/safety/records.js';
  import { REMIND_ANSWERS } from '../lib/safety/wording.js';
  import { startsInRow, startFinished, STARTS_LIMIT } from '../lib/safety/starts.js';
  import { validatePackage, contentHash, readiness } from '../lib/content.js';
  import { readUiState, saveUiState } from '../lib/ui-state.js';
  import { LOOKS, applyLook } from '../lib/look.js';
  import { DEFAULT_PREFERENCES, selectSession, selectPracticeSession, scheduleReview, stateForTarget, ratingIntervals, memorySummary, reminderCalendar, targetMatches } from '../lib/learning.js';
  import { checkAnswer, makeRecognitionOptions, buildRecognitionIndex, hasRecognitionOptions, buildTimelineExercise, gradeTimeline, createMapExercise, gradeMapSelection } from '../lib/exercises.js';

  let db = $state.raw(null);
  // The learner's history and its copies (lib/safety). A start that cannot go on throws `stopped`, and the layout shows the rescue screen.
  let safety = $state.raw(null), stopped = $state.raw(null), missingAnswers = $state.raw(null), slowStart = $state(false);
  $effect(() => { if (stopped) throw stopped; });
  let view = $state('today');
  let loading = $state(true);
  let error = $state('');
  let toast = $state('');
  let busy = $state(false);
  let data = $state.raw(null);
  let maps = $state.raw([]);
  let artworkMedia = $state.raw([]);
  let sourceRecords = $state.raw([]);
  let sourceStatus = $state('');
  let sourceProgress = $state('');
  let baseMedia = [];
  let basePackage;
  const sourceBatchSize = 8;
  let states = $state.raw([]);
  let reviews = $state.raw([]);
  let logs = $state.raw([]);
  let prefs = $state({ ...DEFAULT_PREFERENCES });
  let session = $state.raw(null);
  let sessionScreen = $state(false);
  let introduction = $state(false);
  let learnedFirst = $state(false);
  // The learner approved a typed answer the grader did not recognise. Stored as self-assessment, never as "Satt lett".
  let selfApproved = $state(false);
  let preparedTargetId = $state('');
  let savedSessions = $state.raw([]);
  let quizCollection = $state('');
  let quizLevel = $state(2);
  let atlasTab = $state('tid');
  let meTab = $state('fremgang');
  let quizMode = $state('mixed');
  let quizSetup = $state(false);
  // Quiz-off: its screen is open in I dag; info is what the game reports (phase, code, question) for the shell around it.
  // Quiz-off has its own tab. Once opened, its screen stays alive behind the other tabs, so a game keeps its connection.
  let quizoffOpen = $state(false);
  let quizoffInfo = $state.raw(null);
  let quizoffInvite = $state.raw(null);
  // The Spill tab (lib/games): which game is open there, and what it reports for the shell and the feedback.
  let gameOpen = $state('');
  let gameInfo = $state.raw(null), gameWins = $state(0);
  let playing = $derived(view==='spill' && Boolean(gameInfo?.playing));
  // The memory trainer (lib/hukommelse): its stored record as read at the start, the loaded module, and an exercise on the screen.
  let memorySaved = $state.raw(null), mem = $state.raw(null), memFailed = $state(false), memoryLine = $state.raw(null);
  let training = $state(false), trainingInfo = $state.raw(null), trainingFrom = 0;
  // Dagens gåte: whether today's is waiting, and which riddles are open. Read again when a clue is used, and at midnight.
  let gate = $state.raw(null);
  $effect(()=>{chestDay;gameInfo;if(db && !loading)void gateStatus(db,new Date()).then(next=>{gate=next;},()=>{});});
  // Lytt og gå (lib/lytt): what its screen was opened for, and what it last reported. A round that is put away still has its question open.
  let listen = $state.raw(null), listenInfo = $state.raw(null);
  let listenUnits = $derived(todaysUnits({queue:todaysDaily?.queue,units:selection.units,known:id=>data?.curriculum?.units.some(u=>u.id===id)}));
  let progressTab = $state('overview');
  // Where the learner was (tabs, open page, search, timeline, quiz choices, scroll), kept between visits.
  let timelineState = $state({zoom:'',domain:'',selectedId:''});
  let scrollY = $state(0);
  let uiReady = $state(false);
  let restoreScroll = 0;
  const uiSnapshot = () => ({view,atlasTab,meTab,progressTab,query,trail,lexicon:{...lexicon},passed,gameCard:lastGame?.card?{game:lastGame.game,step:lastGame.step,answered:lastGame.answered,card:{id:lastGame.card.id}}:null,quizSetup,quiz:{collection:quizCollection,level:quizLevel,mode:quizMode},timeline:{...timelineState},album:{...album},game:gameOpen,training,trainingCard:trainingInfo?.card?{key:trainingInfo.key,answered:trainingInfo.answered,card:{id:trainingInfo.card.id}}:null,listen:{mode:listen?listenInfo?.mode || listen.mode:'',ids:listenInfo?.ids || listen?.ids || [],card:listenInfo && !listenInfo.answered?listenInfo.card?.id || '':''},scrollY});
  function keepUiState(){try{saveUiState(localStorage,uiSnapshot());}catch{/* The app still works; it just opens at the start next time. */}}
  $effect(()=>{const state=uiSnapshot();if(uiReady && state)keepUiState();});
  let journalWarning = false;
  const stageLabel = stage => ({foundation:'Grunnlag',details:'Detaljer',connections:'Avansert'}[stage] || stage);
  function draftNow() { return questionDraft(current?.id,{answer,formatDraft,correct,revealed,usedHint,hintLevel,timelineOrder,selectedRegion,mapView,introduction,learnedFirst,gradeNote,selfApproved}); }
  $effect(()=>{
    if(loading || !session || (current && preparedTargetId!==current.id))return;
    const draft=draftNow();
    try {saveJournal(localStorage,session,draft,sessionScreen,view);}
    catch {if(!journalWarning){journalWarning=true;notify('Kunne ikke lagre det påbegynte svaret.');}}
  });
  let revealed = $state(false);
  let answer = $state('');
  let formatDraft = $state.raw({});
  $effect(()=>{document.documentElement.classList.toggle('quiz-active',playing || view==='me' && training || (view==='quizoff'?['question','vote','reveal'].includes(quizoffInfo?.phase):view==='today' && sessionScreen && session?.status==='active'));});
  $effect(()=>{if(view==='quizoff')quizoffOpen=true;});
  // The tab bar marks the Quiz-off tab while a game is going on and another tab is open.
  $effect(()=>{window.dispatchEvent(new CustomEvent('atlas-quizoff-live',{detail:Boolean(quizoffInfo?.inGame)}));});
  // When the host starts the game, every player is taken to the first question, wherever they were in the app.
  let quizoffPhase='';
  $effect(()=>{const phase=quizoffInfo?.phase || '';if(quizoffPhase==='lobby' && phase==='question' && view!=='quizoff')navigate('quizoff');quizoffPhase=phase;});
  $effect(()=>{if(revealed && sessionScreen){void tick().then(()=>{document.querySelector('#recall')?.blur();document.querySelector('#answer-heading')?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});});}});
  let correct = $state(null);
  let usedHint = $state(false);
  let hintLevel = $state(0);
  let timelineOrder = $state.raw([]);
  let selectedRegion = $state('');
  let query = $state('');
  // The encyclopedia (lib/leksikon): the pages opened after one another, the search being used, and the loaded module.
  let trail = $state.raw(emptyTrail()), searching = $state(false), lexicon = $state({letter:'A',group:'',filter:'',domain:''}), passed = $state.raw([]);
  let lex = $state.raw(null), lexFailed = $state(false), lastGame = $state.raw(null);
  let entry = $derived(topPage(trail));
  // A game that is paused still has its question open, so what it last reported counts.
  let openNow = $derived(openQuestions({session,current,revealed,introduction,quizoff:quizoffInfo,game:gameInfo || lastGame,training:trainingInfo,riddles:gate?.open || null,listen:listenInfo}));
  let lookup = $derived(waitingQuestion(openNow,passed));
  let storageInfo = $state.raw({});
  let offlineReady = $state(false);
  let updateReady = $state(false);
  let registration;
  let appCheck = $state.raw({state:'idle'});
  let appChecker;
  async function checkAppUpdate(manual=false){if(appChecker)await appChecker.check(manual);}
  let installed = $state(false);
  let installPrompt = $state.raw(null);
  let notice = $state('');
  let offlineTest = $state(false);
  let mapView = $state.raw(null);
  let quizMap = $state();
  let pendingDestruction = $state('');
  let lastUpdate = $state.raw(null);

  const ratingLabels = ['Igjen', 'Vanskelig', 'Bra', 'Lett'];
  const ratingNotes = ['Husket ikke', 'Husket med innsats', 'Husket riktig', 'Husket lett'];
  const reasonLabel = reason => reason===PERSPECTIVE_REASON?'Perspektiv':reason==='Connected introduction'?'Nytt holdepunkt':reason==='Connected recall'?'Neste sammenheng': reason === 'Due review' ? 'Repetisjon' : reason === 'New knowledge' ? 'Ny kunnskap' : reason === 'Session retry' ? 'Nytt forsøk i denne quizen' : reason === 'Extra practice' ? 'Ekstraøving' : reason;
  const modeLabel = mode => ({theme:'KJENN IGJEN TEMAET',listen:'HØR MUSIKKEN',distance:'NÆRMEST I TID',estimate:'NÅR SKJEDDE DET?',recall:'SKRIV SVARET',recognition:'FLERVALG',outline:'GJENKJENN OMRISS',map:'KART',timeline:'TIDSLINJE',matching:'KOBLE SAMMEN','before-after':'HVA KOM FØRST?',arrows:'HISTORISKE PILER',pick:'VELG FLAGG','border-walk':'NABOREISE'}[mode] || mode);
  const subjectLabel = subject => ({history:'Historie',geography:'Geografi',politics:'Politikk',literature:'Litteratur',art:'Kunst',science:'Vitenskap',philosophy:'Filosofi',economics:'Økonomi',language:'Språk',religion:'Religion',nobel:'Nobelpriser',historiography:'Historiesyn','current-affairs':'Aktuelt'}[subject] || subject);
  const typeLabel = type => ({'topic':'Emne','document':'Dokument','space-mission':'Romoppdrag','military-operation':'Militær operasjon','fictional-character':'Litterær figur',person:'Person','country-area':'Land eller område','municipality':'Kommune','award-event':'Pristildeling',country:'Land',city:'By',region:'Region',event:'Hendelse',work:'Verk',concept:'Begrep',organization:'Organisasjon',award:'Pris',discovery:'Oppdagelse',movement:'Bevegelse',office:'Embete',period:'Periode',artwork:'Kunstverk',scientific_discovery:'Vitenskapelig oppdagelse',historical_event:'Historisk hendelse',literary_work:'Litterært verk','literary-work':'Litterært verk','political-office':'Politisk embete','former-county':'Tidligere fylke',county:'Fylke',lens:'Historiesyn','scholarly-work':'Faglig verk',threshold:'Terskel i Big History','news-event':'Nyhet'}[type] || type);
  const relationLabel = type => ({'born-in':'Født i','died-in':'Døde i','located-in':'Ligger i','part-of':'Del av','located-in-country':'Ligger i landet','birthplace-in-current-country':'Fødested ligger i dagens land','award-time-affiliation':'Tilknytning da prisen ble tildelt','awarded-prize':'Pristildeling','award-category':'Priskategori','recognized-contribution':'Anerkjente bidraget',awarded:'Ble tildelt','held-office':'Hadde embetet','succeeded':'Etterfulgte','capital-of':'Hovedstad i','in-region':'Ligger i','formerly-part-of':'Tidligere del av',received:'Mottok','recognized-for':'Anerkjent for','written-by':'Skrevet av','created-by':'Skapt av','prepared-for-visit':'Laget før besøk av','depicts-place':'Viser stedet','concerns-document':'Gjelder dokumentet','involves-person':'Omfatter personen','took-place-in':'Fant sted i',adopted:'Vedtok',drafted:'Skrev utkast til',commanded:'Ledet',established:'Opprettet','founded-under':'Grunnlagt under','crew-member':'Medlem av besetningen','author-of':'Forfatter av','features-character':'Har figuren','uses-device':'Bruker virkemiddelet','work-type':'Verkstype',borders:'Grenser til','knowledge-flow':'Kunnskapsflyt','shaped-lens':'Stemme i historiesynet','key-work-for':'Nøkkelverk for','uses-concept':'Bruker begrepet',proposed:'Knyttet til begrepet',influenced:'Påvirket','emplotted-as':'Lest som',precedes:'Kom før','views-through':'Ser på',mentions:'Omtaler'}[type] || type);
  const worldIds = ['nor','fra','ita','bra','jpn','egy','usa','ind','aus','deu','esp','zaf','gbr','swe','fin','dnk','pol'];
  function regionSpan(region) {
    const numbers = region.path.match(/-?\d+(?:\.\d+)?/g)?.map(Number) || [];
    const xs = numbers.filter((_,i)=>i%2===0), ys = numbers.filter((_,i)=>i%2===1);
    return xs.length ? (Math.max(...xs)-Math.min(...xs))*(Math.max(...ys)-Math.min(...ys)) : 0;
  }

  let toastTimer;
  function notify(text) { toast = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { if (toast === text) toast = ''; }, Math.max(3500, text.length * 70)); }
  function reportStatus(text) { window.dispatchEvent(new CustomEvent('atlas-status', {detail:text})); }
  async function recordError(component, failure) {
    const message = failure?.message || String(failure);
    error = isQuotaError(failure) ? 'Det er ikke plass til å lagre på telefonen. Slett noe du ikke trenger, og prøv igjen. Det du har skrevet, står her fortsatt.' : message;
    if (db) try { await logEvent(db, component, message, 'error'); } catch {}
  }
  // The phone can close the database while the app is in the background. Then it is opened again.
  async function connect() { const opened = await openDatabase(); opened.addEventListener('close', () => { if (db === opened) void reconnect(); }); db = opened; }
  async function reconnect() { try { db?.close(); await connect(); return true; } catch { return false; } }
  async function checkConnection() { try { await get(db,'settings','preferences'); } catch (failure) { if (isConnectionError(failure)) await reconnect(); } }
  async function run(task) {
    if (busy) return;
    busy = true; error = '';
    try { await task(); } catch (failure) {
      if (isConnectionError(failure) && await reconnect()) error = 'Telefonen hadde lukket lagringen. Den er åpnet igjen. Prøv en gang til.';
      else await recordError('application', failure);
    }
    finally { busy = false; }
  }
  const dayKey = d => `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
  const displayDate = value => new Date(value).toLocaleDateString('nb-NO', {month:'short',day:'numeric'});
  function intervalLabel(date) {
    const minutes = Math.max(1, Math.round((new Date(date) - new Date()) / 60000));
    if (minutes < 60) return `${minutes} min`;
    if (minutes < 1440) return `${Math.round(minutes / 60)} t`;
    if (minutes < 2880) return 'I morgen';
    return `${Math.round(minutes / 1440)} dager`;
  }
  function whenLabel(date) {
    const days = Math.round((new Date(date) - new Date()) / 86400000);
    return days < 1 ? 'senere i dag' : days === 1 ? 'i morgen' : days < 60 ? `om ${days} dager` : `om ${Math.round(days/30)} måneder`;
  }
  function download(value, name, type = 'application/json') {
    const blob = new Blob([typeof value === 'string' ? value : JSON.stringify(value, null, 2)], {type});
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function sourceFor(id) { return data?.sources.find(s => s.id === id); }
  function titleFor(id) { return data?.collections.find(c => c.id === id)?.title || id; }

  let worldGraph = $derived(data?.perspectives ? buildWorldGraph(data) : null);
  let recognitionIndex = $derived(buildRecognitionIndex(data?.targets || []));
  let knownNames = $derived(knownNameSet(data));
  let targets = $derived.by(() => {
    if (!data) return [];
    const core = data.targets.filter(t => t.unitId);
    const legacy = data.targets.filter(t => !t.unitId);
    const base = legacy.map(t => ({...t, mode:'recall'}));
    const recognition = legacy.filter(t => t.answerFormat!=='explanation' && hasRecognitionOptions(t, recognitionIndex))
      .map(t => ({...t, id:`${t.id}:recognition`, baseId:t.id, mode:'recognition', significance:Math.max(1,t.significance-1)}));
    const byIso = new Map(data.entities.filter(e => e.iso3).map(e => [e.iso3.toLowerCase(), e]));
    const mapTargets = maps.flatMap(dataset => dataset.regions.filter(r => dataset.id === 'norway' || worldIds.includes(r.id) || (byIso.has(r.id) && regionSpan(r) >= 450 && !['fji','atf'].includes(r.id))).flatMap(rawRegion => {
      // Country names come from the Norwegian register; the map file only has English names for most countries.
      const region = dataset.id === 'world' && byIso.has(rawRegion.id) ? {...rawRegion, label: byIso.get(rawRegion.id).label} : rawRegion;
      const countryEntity = (dataset.id === 'world' && byIso.get(region.id)) || data.entities.find(e => e.label.toLowerCase() === region.label.toLowerCase());
      const collectionIds = dataset.id === 'norway' ? ['norway'] : ['world-geography'];
      const span = regionSpan(rawRegion);
      // Familiar or large countries are easier to find; small and rarely mentioned ones are not.
      const familiarity = dataset.id === 'norway' ? 1 : FAMILIAR_ISO3.has(region.id) ? 1 : span >= 2500 ? 2 : 3;
      const common = { entityId:countryEntity?.id, collectionIds, datasetId:dataset.id, regionId:region.id, answer:region.label, familiarity,
        acceptedAnswers:[], explanation:`${region.label} er markert på det publiserte kartet over ${dataset.id === 'norway' ? 'norske fylker' : 'verdens land'}.`,
        sourceIds:[], difficulty:2, significance:3, kind:'recognition' };
      return [{...common,id:`map:${dataset.id}:${region.id}`,mode:'map',prompt:`Finn ${region.label} på kartet.`},
        {...common,id:`outline:${dataset.id}:${region.id}`,mode:'outline',prompt:`Hvilket ${dataset.id === 'norway' ? 'fylke' : 'land'} er dette?`}];
    }));
    const timelines = timelineTargets(data);
    const familiarCountries = new Set(data.entities.filter(e => e.iso3 && FAMILIAR_ISO3.has(e.iso3.toLowerCase())).map(e => e.id));
    const marked = base.map(t => t.id.startsWith('geo-capital-') && familiarCountries.has(t.entityId) ? {...t, familiarCountry:true} : t);
    const estimates = estimateVariants([...core, ...base]);
    const introductions=foundationTargets(data);
    const anchored=new Set(introductions.filter(t=>!t.id.startsWith('foundation:period:')).map(t=>t.entityId));
    return attachKnowledge(assessTargets([...introductions.filter(t=>!t.id.startsWith('foundation:period:') || !anchored.has(t.entityId)), ...core, ...marked, ...recognition.map(t=>familiarCountries.has(t.entityId) && t.id.startsWith('geo-capital-')?{...t,familiarCountry:true}:t), ...estimates, ...mapTargets, ...timelines, ...buildFormatTargets(data,maps), ...simultaneityTargets(data), ...buildThemeTargets(), ...buildListeningTargets(), ...buildDistanceTargets(TIME_ANCHORS), ...(worldGraph?buildWorldTargets(data,worldGraph):[])]),data);
  });
  // Which forms and levels exist for the chosen theme, computed once per theme instead of on every render.
  let availability = $derived.by(() => {
    const levels = new Set(), formats = new Map();
    if (!data) return {levels, formats};
    const base = {...prefs,collectionIds:quizCollection?[quizCollection]:[],subject:'all',fromYear:'',toYear:'',level:0};
    for (const format of [...FORMAT_CHOICES, ...WORLD_FORMAT_CHOICES]) {
      const found = new Set();
      for (const t of targets) if (!found.has(t.level) && targetMatches(t,{...base,objective:format.id},data.collections) && (format.id!=='chronology' || t.mode==='timeline')) found.add(t.level);
      if (found.size) formats.set(format.id, [...found].sort());
    }
    for (const t of targets) if (targetMatches(t,{...base,objective:quizMode},data.collections)) levels.add(t.level);
    return {levels, formats};
  });
  function formatAvailable(mode) {
    // A level-N quiz also uses level N-1, so a form is available when either level has it.
    const levels = availability.formats.get(mode) || [];
    return levels.includes(quizLevel) || levels.includes(quizLevel-1) || (quizLevel===0 && levels.length>0);
  }
  // Register questions are ordered partly by the learner's own weighting of impact, actuality and nearness.
  let relevance = $derived(worldGraph ? relevanceScores(worldGraph,{...DEFAULT_RELEVANCE,...prefs.relevance}).scores : new Map());
  let rankedTargets = $derived(relevance.size ? targets.map(t=>({...t,relevance:relevance.get(t.entityId) || 0})) : targets);
  let coreProgress = $derived(data?.curriculum ? curriculumProgress(data.curriculum,targets,states,reviews) : null);
  let selection = $derived(!data ? {queue:[],dueCount:0,newCount:0,eligibleCount:0} : data.curriculum ? buildDailySession({data,targets,states,reviews,preferences:prefs,now:new Date(clock)}) : selectConnectedSession(data,rankedTargets, states, prefs, new Date(), data.collections, reviews));
  // Today's chapter with perspectives woven in: the same era from another subject, an arrow, or a lens.
  let dailyPlan = $derived(data?.curriculum && selection.units?.length ? weavePerspectives({queue:selection.queue,units:selection.units,curriculum:data.curriculum,targets,reviews,progress:coreProgress,level:preferredLevel(prefs)}) : selection.queue);
  let clock = $state(Date.now());
  // Geography units practise place knowledge on the offline maps.
  const UNIT_MAPS = {'geo-norges-fylker-byer':/^/,'geo-norges-landskap':/^/,'geo-kontinenter-hav':/./,'geo-europa':/Europa/,'geo-asia':/Asia/,'geo-afrika':/Afrika/,'geo-amerika':/Amerika|Karibia/,'geo-oseania-polar':/Australia|Melanesia|Mikronesia|Polynesia/};
  function unitMapTargets(unitId) {
    const pattern = UNIT_MAPS[unitId];
    if (!pattern) return [];
    const norway = unitId.startsWith('geo-norges');
    const labels = new Map(data.entities.map(e => [e.id, e.label]));
    const parents = id => data.relationships.filter(r => ['in-region','located-in','part-of'].includes(r.type) && r.from === id && data.entities.find(e => e.id === r.to)?.type === 'region').map(r => r.to);
    const regionsOf = id => { const seen = new Set(); let frontier = parents(id); while (frontier.length) { frontier.forEach(r => seen.add(r)); frontier = frontier.flatMap(parents).filter(r => !seen.has(r)); } return [...seen].map(r => labels.get(r)).join(' '); };
    return targets.filter(t => t.mode === 'map' && (norway ? t.datasetId === 'norway' : t.datasetId === 'world' && pattern.test(regionsOf(t.entityId)))).map(t => t.id);
  }
  // Every unfinished quiz, the active one and those set aside for another quiz, newest first.
  let openList = $derived(data ? openSessions(session,savedSessions,{now:new Date(clock),exists:entryExists}) : []);
  let todaysDaily = $derived(openList.find(isDaily) || null);
  let otherOpen = $derived(openList.filter(s=>!isDaily(s)));
  // After today's session is done, anything more is optional; the start page says so.
  let dailyDone = $derived(dailyDoneToday(session,savedSessions,new Date(clock)));
  // Chapters already worked on in a finished session today; a further session there brings the next cards, not a repeat.
  let doneChapters = $derived(new Set([session,...savedSessions].filter(s=>s && isDaily(s) && s.status==='completed' && sameDay(s.completedAt || s.updatedAt || s.startedAt,clock)).map(s=>s.chapter?.title).filter(Boolean)));
  const continuesNote = title => doneChapters.has(title) ? 'Samme emne som i dagens økt, med kort du ikke har sett ennå.' : '';
  let todaysMix = $derived.by(()=>{
    if(!todaysDaily)return null;
    const answeredToday=new Set(reviews.filter(r=>sameDay(r.timestamp,clock) && !r.id?.startsWith(`${todaysDaily.sessionId}:`)).map(r=>r.targetId));
    return sessionMix(todaysDaily,{perspectiveReason:PERSPECTIVE_REASON,answeredToday});
  });
  // A quiz the learner set aside more recently than today's session is offered first.
  let resumeFirst = $derived(Boolean(otherOpen.length && (!todaysDaily || lastActivity(otherOpen[0])>lastActivity(todaysDaily))));
  // An unfinished daily session from an earlier day; today's plan takes over its due cards and topics.
  let staleDaily = $derived(session?.status==='active' && isDaily(session) && Boolean(current || currentLesson) && !sameDay(session.startedAt,clock));
  // What the daily plan works on: the chosen chapter, the subjects and the order. Changes are saved at once.
  let chosenUnit = $derived(data?.curriculum && coreProgress ? focusUnit(data.curriculum,coreProgress,prefs.focusUnitId) : null);
  let todayChapter = $derived(data?.curriculum ? chapterFor(chosenUnit && selection.units?.includes(chosenUnit.id) ? [chosenUnit.id] : selection.units || [],data.curriculum) : null);
  let focusDomains = $derived(data?.curriculum ? data.curriculum.domains.filter(d=>prefs.collectionIds.includes(d.id)) : []);
  let focusSummary = $derived(`${focusDomains.length ? focusDomains.map(d=>d.title).join(', ') : 'Alle fagområder'} · ${prefs.story!==false ? 'i tidsrekkefølge' : 'grunnleggende emner først'}`);
  let focusPath = $derived(data?.curriculum && coreProgress ? focusedUnits(data.curriculum,coreProgress,prefs) : []);
  let focusOpen = $state(false);
  let streak = $derived(practiceStreak(reviews,new Date(clock)));
  let gradeNote = $state('');
  let currentEntry = $derived(session?.queue[session.index] || null);
  let currentLesson = $derived(isLessonEntry(currentEntry) ? data?.curriculum?.units.find(u=>u.id===currentEntry.unitId) : null);
  let currentUnit = $derived(current?.unitId ? data?.curriculum?.units.find(u=>u.id===current.unitId) : null);
  const unitTitle = id => data?.curriculum?.units.find(u=>u.id===id)?.title || '';
  const domainTitle = id => data?.curriculum?.domains.find(d=>d.id===id)?.title || '';
  let summary = $derived(quizProgress(targets, reviews));
  let progress = $derived(progressDetails(targets,reviews));
  let contentCoverage = $derived(data?learningCoverage(data,targets):[]);
  let abilities = $derived(evidenceOverview(targets,reviews));
  let selfApprovedCount = $derived(reviews.filter(r=>r.selfApproved).length);
  let outcome = $derived(sessionOutcome(session?.results || []));
  let outcomeTotal = $derived(outcome.independent + outcome.supported + outcome.retry);
  const riktig = n => n === 1 ? 'riktig' : 'riktige';
  // The separator stays at the end of a line, never at the start of the next.
  let progressNote = $derived.by(() => {
    const retries = session?.queue?.filter(q => q.sessionRetry).length || 0;
    return [
      ...(outcomeTotal > 0 ? [`${outcome.independent} ${riktig(outcome.independent)} uten hjelp`, `${outcome.supported} med støtte`, `${outcome.retry} å øve videre på`] : []),
      ...(retries ? [`${retries} ekstra forsøk lagt til etter spørsmålene`] : [])
    ];
  });
  let retryIds = $derived(retryTargets(session?.results || []));
  let current = $derived(session && !isLessonEntry(session.queue[session.index]) ? targets.find(t => t.id === session.queue[session.index]?.id) : null);
  let currentArtwork = $derived(artworkMedia.find(m=>m.entityId===(current?.media || current?.entityId)));
  let answerStyle = $derived(answerPresentation(current));
  let hints = $derived(hintSteps(current));
  function nextHint() { if (hintLevel < hints.length) { hintLevel += 1; usedHint = true; } }
  let explanationContext = $derived(contextualExplanation(data || {},current,targets,reviews,session?.queue.slice((session?.index||0)+1).map(q=>q.id)||[]));
  let connections = $derived(explanationContext.connections);
  let currentObjective = $derived(data?.learningObjectives?.find(o=>o.id===session?.queue[session.index]?.objectiveId));
  let currentState = $derived(current ? stateForTarget(current,targets,states,reviews) : null);
  let intervals = $derived(current ? ratingIntervals(currentState) : {});
  // Whether this answer moves the plan (hukommelse/rule.js). The first answer to a card always does.
  const movesPlan = now => countsAsReview({rescue:Boolean(session?.scope?.rescue),state:currentState,seen:seenLately(memorySaved,current,now),usedHint,learnedFirst,now});
  const retryNote = rating => nextActionNote(session,{correct,usedHint,learnedFirst,rating:effectiveRating(rating,{correct,usedHint,learnedFirst,mode:current?.mode})});
  let reviewedToday = $derived(reviews.filter(r => dayKey(new Date(r.timestamp)) === dayKey(new Date(clock))).length);
  let currentDataset = $derived(current ? maps.find(m=>m.id===current.datasetId) : null);

  // The outline question shows one shape on its own, framed with some air around it.
  let outlineBox = $derived.by(() => {
    if (current?.mode !== 'outline' || !currentDataset) return '0 0 720 290';
    const b = pathBounds(currentDataset.regions.find(r=>r.id===current.regionId)?.path || '', true);
    if (!b) return currentDataset.viewBox;
    const size = Math.max(b[2], b[3]) * 1.35 + 4;
    return `${b[0]+b[2]/2-size/2} ${b[1]+b[3]/2-size/2} ${size} ${size}`;
  });
  function regionBox(id) { const region = currentDataset?.regions.find(r=>r.id===id); const b = region && pathBounds(region.path, true); return b ? [b[0]-b[2]*1.2-6, b[1]-b[3]*1.2-6, b[2]*3.4+12, b[3]*3.4+12] : null; }

  async function restoreSourceContent() {
    basePackage=(await all(db,'packages'))[0];
    const savedRecords=(await get(db,'settings','source-content'))?.records || [];
    try {data=mergeSourceContent(basePackage,savedRecords);sourceRecords=savedRecords;}
    catch {
      sourceRecords=[];
      for(const record of savedRecords)try {mergeSourceContent(basePackage,[...sourceRecords,record]);sourceRecords=[...sourceRecords,record];} catch {sourceStatus='Noe tidligere hentet innhold passer ikke med den installerte pakken. Biblioteket er fortsatt tilgjengelig.';}
      data=mergeSourceContent(basePackage,sourceRecords);
    }
    artworkMedia=[...baseMedia,...sourceRecords.map(record=>record.media).filter(Boolean).filter(media=>!baseMedia.some(old=>old.entityId===media.entityId))];
  }
  async function loadMoreSources(entityId='') {
    if(offlineTest)throw new Error('Koble til nettet for å hente nye bilder og spørsmål.');
    const candidates=data.entities.filter(item=>(!entityId || item.id===entityId) && sourceQueries(item,data.sources).length && (entityId || !sourceRecords.some(record=>record.entityId===item.id))).slice(0,sourceBatchSize);
    if(!candidates.length){sourceStatus='Alle tilgjengelige kildeposter i dette utvalget er hentet.';return;}
    let added=0,pictures=0,failed=0;
    const originalCount=data.targets.length;
    for(const [index,item] of candidates.entries()) {
      sourceProgress=`Henter ${index+1} av ${candidates.length}: ${item.label}`;
      try {
        const result=await loadSourceContent(item,data,{knownMedia:artworkMedia});
        let pictureFailed=false;
        if(result.media)try {result.media=await downloadSourceImage(result.media);} catch {result.media=null;pictureFailed=true;}
        const old=sourceRecords.find(record=>record.entityId===item.id);
        const record={entityId:item.id,...result,media:result.media || old?.media || null};
        const records=[...sourceRecords.filter(record=>record.entityId!==item.id),record];
        const merged=mergeSourceContent(basePackage,records);
        if(records.reduce((sum,record)=>sum+(record.media?.bytes || 0),0)>8000000)throw new Error('Bildebiblioteket har nådd grensen på 8 MB.');
        await put(db,'settings',{id:'source-content',records});
        sourceRecords=records;data=merged;
        artworkMedia=[...baseMedia,...records.map(record=>record.media).filter(Boolean).filter(media=>!baseMedia.some(old=>old.entityId===media.entityId))];
        added++;if(result.media)pictures++;if(pictureFailed)failed++;
      }catch {failed++;}
    }
    sourceProgress='';
    sourceStatus=`${added} kildeposter hentet · ${pictures} nye bilder · ${data.targets.length-originalCount} nye spørsmål.${failed?' Noe innhold kunne ikke hentes. Prøv igjen på emnesiden.':''}`;
  }
  // Damaged records are left out here and set aside at the next start, so one of them never stops the page.
  function showHistory(stores) { ({states,reviews,logs,sessions:savedSessions} = stores); }
  async function refresh() { showHistory(sortRecords((await readPersonal(db)).stores).good); }
  async function savePreferences(silent = false) {
    if (prefs.fromYear !== '' && prefs.toYear !== '' && Number(prefs.fromYear)>Number(prefs.toYear)) throw new Error('Startåret må være før sluttåret.');
    clearTimeout(prefsTimer); prefsPending = '';
    await storePreferences(JSON.stringify(prefs));
    if(!silent) notify('Utvalget er lagret.');
  }
  function toggleCollection(id) {
    prefs.collectionIds = prefs.collectionIds.includes(id) ? prefs.collectionIds.filter(x=>x!==id) : [...prefs.collectionIds,id];
    keepFocusInDomains();
  }
  const isDomain = id => Boolean(data?.curriculum?.domains.some(d=>d.id===id));
  function allDomains() { prefs.collectionIds = prefs.collectionIds.filter(id=>!isDomain(id)); }
  // A chosen chapter outside the chosen subjects would surprise; the subjects win.
  function keepFocusInDomains() {
    const unit = data?.curriculum?.units.find(u=>u.id===prefs.focusUnitId), domains = prefs.collectionIds.filter(isDomain);
    if (unit && domains.length && !domains.includes(unit.domainId)) prefs.focusUnitId = '';
  }
  function chooseChapter(id) {
    // Choosing a topic outside the chosen subjects adds its subject, so the choice is not undone.
    const unit = data?.curriculum?.units.find(u=>u.id===id), domains = prefs.collectionIds.filter(isDomain);
    if (unit && domains.length && !domains.includes(unit.domainId)) prefs.collectionIds = [...prefs.collectionIds,unit.domainId];
    prefs.focusUnitId = id;
    notify(todaysDaily ? `${unitTitle(id)} kommer i neste økt. Dagens påbegynte økt fortsetter som før.` : `${unitTitle(id)} er valgt som dagens kapittel.`);
  }
  // Preferences are saved as soon as they change; there is no separate save step to forget.
  let prefsReady = false, prefsTimer, prefsPending = '';
  let prefsNote = $state('');
  async function storePreferences(snapshot) {
    prefsPending = '';
    const record = JSON.parse(snapshot);
    if (record.fromYear !== '' && record.toYear !== '' && Number(record.fromYear)>Number(record.toYear)) { prefsNote = 'Startåret må være før sluttåret. Årene er ikke lagret ennå.'; return; }
    prefsNote = '';
    document.documentElement.dataset.theme = record.theme;
    try { await put(db,'settings',record); } catch (failure) { await recordError('preferences',failure); }
  }
  // The look changes the moment it is picked, without waiting for the save.
  $effect(()=>{ const look=prefs.look; if (prefsReady) applyLook(look); });
  // Chests and Samlingen (lib/chests). What has been earned is worked out from the stored history, so a chest is never lost or
  // given twice; this only runs again whenever answers, sessions or the package change.
  let chestKit = $state.raw(null), chestRecord = $state.raw(null), openChestId = $state(''), chestInfo = $state.raw(null);
  let album = $state({set:'',card:''});
  let chestsOn = $derived(prefs.chests !== false);
  let chestDay = $derived(dayKey(new Date(clock)));
  let chestCatalogue = $derived(chestKit && data ? chestKit.catalogueFor(basePackage) : null);
  let openingChest = $derived(chestsOn && openChestId ? chestRecord?.chests.find(c=>c.id===openChestId) : null);
  let chestsLeft = $derived(chestRecord ? chestRecord.chests.filter(c=>!c.openedAt && c.id!==openChestId) : []);
  $effect(()=>{
    if(loading || !data?.curriculum || !chestsOn)return;
    // A win in a game, and a new day, can give a chest too.
    const input={pack:basePackage,sessions:savedSessions,reviews,progress:coreProgress,wins:gameWins,day:chestDay};
    void (async()=>{chestKit ||= await import('../lib/chests/index.js');chestRecord=(await chestKit.syncChests(db,input)).record;})().catch(failure=>logEvent(db,'chests',failure?.message || String(failure),'error').catch(()=>{}));
  });
  // Switched off, the album's tab is gone; Atlas opens on one that exists.
  $effect(()=>{if(!chestsOn && atlasTab==='samlingen')atlasTab='tid';});
  async function changeChests(change) { const result=await change; if(result.record)chestRecord=result.record; return result; }
  async function leaveChest(id,card='') {
    openChestId='';chestInfo=null;
    if(id)await changeChests(chestKit.finishChest(db,id));
    if(card){album={set:'',card};atlasTab='samlingen';navigate('atlas');}
  }
  async function nextChest(id) { await changeChests(chestKit.finishChest(db,id)); openChestId=chestRecord.chests.find(c=>!c.openedAt)?.id || ''; }
  // A card is tested with its own questions, or with those of the cards it is connected to.
  const cardTargets = card => { const own=targets.filter(t=>t.entityId===card.id); if(own.length)return own; const near=new Set(card.related); return targets.filter(t=>t.unitId?near.has(`unit:${t.unitId}`):near.has(t.entityId)); };
  const cardTest = card => card.unitId ? 'Test deg på emnet' : targets.some(t=>t.entityId===card.id) ? 'Test deg på kortet' : cardTargets(card).length ? 'Test deg på det kortet henger sammen med' : '';
  function testCard(card) {
    if(card.unitId)return beginSession(null,{unitId:card.unitId,unitMode:'learn',title:card.title});
    return beginSession('mixed',{targetIds:cardTargets(card).map(t=>t.id),level:0,title:card.title});
  }
  function flushPreferences() { clearTimeout(prefsTimer); if (prefsPending) void storePreferences(prefsPending); }
  $effect(()=>{
    const snapshot = JSON.stringify(prefs);
    if (!prefsReady || !db) return;
    prefsPending = snapshot; clearTimeout(prefsTimer); prefsTimer = setTimeout(flushPreferences,250);
  });
  const LEGACY_ROUTES = {learn:['atlas','emner'],world:['atlas','kart'],explore:['atlas',''],focus:['me','okten'],progress:['me','fremgang'],settings:['me','innstillinger']};
  function resolveRoute(route) {
    const [next,tab] = LEGACY_ROUTES[route] || [['today','atlas','spill','quizoff','me'].includes(route)?route:'today',''];
    if (next==='atlas' && tab) atlasTab = tab;
    if (next==='me' && tab) meTab = tab;
    return next;
  }
  // Moving elsewhere (a quiz-off that starts, too) leaves an open chest; it waits on I dag as before.
  function navigate(route) { openChestId = ''; listen = null; const next = resolveRoute(route); setHash(next); pushed = 0; if (next === 'atlas') trail = emptyTrail(); view = next; sessionScreen = false; window.scrollTo(0,0); }
  // The relevance weights live in one place, next to the map that shows what they do.
  async function openWeights() { atlasTab = 'kart'; navigate('atlas'); await tick(); requestAnimationFrame(()=>{ const panel=document.querySelector('#world-weights'); if (panel) { panel.open=true; panel.scrollIntoView({block:'start'}); } }); }
  // Deg → Fremgang → Hukommelse. The module is fetched when it is opened, or a little after the start for the line on I dag.
  function openMemory() { meTab='fremgang'; progressTab='memory'; navigate('me'); }
  let loadingMemory;
  const loadMemory = () => loadingMemory ||= import('../lib/hukommelse/index.js').then(module=>{mem={...module,store:module.createMemory(()=>db,{onchange:record=>{memorySaved=record;},onfail:failure=>{if(isConnectionError(failure))void reconnect();else void logEvent(db,'hukommelse',failure?.message || String(failure),'error').catch(()=>{});}})};},()=>{loadingMemory=null;memFailed=true;});
  $effect(()=>{if(data && db && !loading && view==='me' && (training || meTab==='fremgang' && progressTab==='memory')){memFailed=false;void loadMemory();}});
  // Looked up when nothing else is going on, and shown last on I dag, where it pushes nothing down.
  $effect(()=>{
    if(loading || !data || view!=='today' || sessionScreen || quizSetup || reviews.length<20)return;
    const input={targets,states,reviews,curriculum:data.curriculum,knownNames},done=dailyDone;
    const timer=setTimeout(()=>void loadMemory().then(()=>{if(mem)memoryLine=mem.todayLine(mem.store.analysis(input),{done,trained:new Set(mem.store.record.trained.map(item=>item.key))});}).catch(()=>{memoryLine=null;}),2500);
    return ()=>clearTimeout(timer);
  });
  function leaveTraining(){training=false;scrollBack(trainingFrom);}
  // Every link to a topic, person, place, work or idea opens its page in the encyclopedia, and «Tilbake» returns to where it was opened from.
  $effect(()=>{if(!data || !db || lex || lexFailed || view!=='atlas')return;import('../lib/leksikon/index.js').then(module=>{lex={...module,shelf:module.createShelf(()=>db,failure=>void recordError('leksikon',failure))};},()=>{lexFailed=true;});});
  let lexKit = $derived(lex && data ? lex.kitFor(data,artworkMedia) : null);
  let stepping = false, pushed = 0, scrollTurn = 0;
  function setHash(hash){if(window.location.hash!==`#${hash}`){stepping=true;window.location.hash=hash;}}
  function openEntry(id,card='') {
    if(!id)return;
    const inside=view==='atlas' && entry;
    if(!inside)pushed=0;
    trail=openPage(inside?trail:emptyTrail(),id,{y:window.scrollY,card,from:{view,tab:view==='atlas'?(searching || query.trim()?'sok':atlasTab):'',y:window.scrollY,session:view==='today' && sessionScreen}});
    openChestId='';listen=null;view='atlas';sessionScreen=false;pushed++;scrollTurn++;setHash(`atlas/${trail.pages.length}`);window.scrollTo(0,0);
  }
  const openUnit = id => openEntry(`unit:${id}`);
  // The page behind can still be loading its parts, so the position is set once there is room for it.
  function scrollBack(y){const turn=++scrollTurn;let tries=0;const go=()=>{if(turn!==scrollTurn)return;if(document.documentElement.scrollHeight-window.innerHeight>=y || ++tries>60)window.scrollTo(0,y);else requestAnimationFrame(go);};void tick().then(()=>requestAnimationFrame(go));}
  function stepTo(depth) {
    const step=goBack(trail,depth);trail=step.trail;
    if(!step.trail.pages.length){const from=step.from;view=from?.view || 'atlas';if(from?.session && ['active','completed'].includes(session?.status))sessionScreen=true;if(from?.tab && from.tab!=='sok')atlasTab=from.tab;}
    scrollBack(step.y);
  }
  // Swiping back and the button do the same: the button uses the phone's own history while this visit has any.
  function leaveEntry(){if(pushed>0){history.back();return;}stepTo(trail.pages.length-1);history.replaceState(history.state,'',`#${view==='atlas' && trail.pages.length?`atlas/${trail.pages.length}`:view}`);window.dispatchEvent(new Event('atlas-route'));}
  function returnToQuestion(kind){listen=kind==='lytt'?{mode:'round',ids:[]}:null;if(kind==='lytt')return;if(kind==='trening'){training=true;openMemory();}else if(kind==='quiz')void run(()=>resumeSession());else{if(kind==='spill')gameOpen=lastGame?.game || '';if(kind==='gate')gameOpen='dagens-gate';navigate(kind==='gate'?'spill':kind);}}
  async function prepareQuestion(draft = null) {
    const saved=restoreDraft(current,draft);
    answer = saved?.answer || ''; formatDraft = saved?.formatDraft || {}; correct = saved?.correct ?? null; revealed = saved?.revealed || false;
    usedHint = saved?.usedHint || false; hintLevel = saved?.hintLevel ?? (usedHint ? 1 : 0); selectedRegion = saved?.selectedRegion || ''; mapView = saved?.mapView || null;
    timelineOrder = saved?.timelineOrder || (current?.mode === 'timeline' ? buildTimelineExercise(current.timeline).items : []);
    introduction = saved?.introduction ?? Boolean(session?.queue[session.index]?.reason==='Connected introduction' && current?.snapshot);
    learnedFirst = saved?.learnedFirst || false; gradeNote = saved?.gradeNote || ''; selfApproved = saved?.selfApproved || false; preparedTargetId=current?.id || currentLesson?.id || '';
    await tick(); document.querySelector('#main-view')?.focus({preventScroll:true}); window.scrollTo({top:0,behavior:'instant'});
  }
  async function archiveActive() {
    if(session?.status==='active') await put(db,'sessions',{...session,id:session.sessionId,draft:draftNow()});
  }
  async function beginSession(practiceObjective = null, scope = null) {
    const pool = scope?.targetIds ? rankedTargets.filter(t=>scope.targetIds.includes(t.id)) : scope?.entityIds ? rankedTargets.filter(t=>scope.entityIds.includes(t.entityId)) : scope?.entityId ? rankedTargets.filter(t=>t.entityId===scope.entityId) : rankedTargets;
    const level = scope?.level ?? (scope?.depth ? levelFromDepth(scope.depth) : scope?.targetIds ? 0 : quizLevel);
    const focus = scope ? {...prefs,collectionIds:scope.collectionId?[scope.collectionId]:[],subject:'all',fromYear:'',toYear:'',level} : prefs;
    // A rescue round is an ordinary session with chosen cards; what counts is decided when each one is answered.
    const rescued = scope?.rescue ? scope.targetIds.map(id=>pool.find(t=>t.id===id)).filter(Boolean) : null;
    let selected, planned=false, practice=Boolean(practiceObjective && !scope?.learningPathId);
    if (rescued) { selected = {queue:rescued.map(target=>({target,reason:'Due review',unitId:target.unitId}))}; planned = true; }
    else if (scope?.unitId) {
      const learn = scope.unitMode!=='review' ? buildDailySession({data,targets,states,reviews,preferences:prefs,unitIds:[scope.unitId]}) : {queue:[]};
      selected = learn.queue.length ? learn : buildUnitReview({data,targets,states,reviews,unitId:scope.unitId,preferences:prefs});
      planned = true; practice = !learn.queue.length;
    }
    else if (scope?.learningPathId) selected = selectLearningPath(data,scope.learningPathId,targets,states,focus,reviews);
    else if (practiceObjective) selected = selectPracticeSession(pool,states,focus,practiceObjective,new Date(),data.collections,reviews);
    else { selected = {...selection, queue: dailyPlan}; planned = Boolean(data.curriculum); }
    if (!selected.queue.length) { notify(scope?.learningPathId?'Du har øvd på disse holdepunktene. Neste steg blir tilgjengelig senere; du kan også velge en fri quiz.':'Ingen spørsmål på dette nivået. Velg et annet nivå eller emne.'); return; }
    await archiveActive();
    const rows = planned ? selected.queue : safeLearningQueue(selected.queue);
    const queue = rows.map(q=>q.target?{id:q.target.id,reason:q.reason,unitId:q.unitId,objectiveId:q.objectiveId,support:q.support}:{id:q.id,reason:q.reason,unitId:q.unitId});
    const startedAt=new Date().toISOString();
    session = {id:'active',difficultyPolicy:'2026-10-11',sessionId:crypto.randomUUID(),startedAt,updatedAt:startedAt,title:scope?.title || (practiceObjective?'Fri quiz':DAILY_TITLE),chapter:!scope && !practiceObjective && data.curriculum?todayChapter:null,scope,objective:practiceObjective,queue,practice,index:0,results:[],status:'active'};
    await put(db,'sessions',session);
    listen = null; sessionScreen = true; quizSetup = false; view = 'today'; setHash('today'); pushed = 0;
    await prepareQuestion(); await refresh(); window.scrollTo(0,0);
  }
  async function finishLesson() {
    const entry=session.queue[session.index];
    const index=session.index+1;
    session={...session,index,draft:null,updatedAt:new Date().toISOString(),results:[...session.results,{id:entry.id,lesson:true}],status:index>=session.queue.length?'completed':'active'};
    await put(db,'sessions',session);
    await prepareQuestion();
  }
  // A content update can retire cards that a saved session still has ahead of it.
  const entryExists = entry => isLessonEntry(entry) ? Boolean(data?.curriculum?.units.some(u=>u.id===entry.unitId)) : targets.some(t=>t.id===entry?.id);
  async function resumeSession(saved = null) {
    const now=new Date().toISOString();
    if(saved) {await archiveActive();session={...dropRetired(saved,entryExists),id:'active',updatedAt:now};await put(db,'sessions',session);await prepareQuestion(session.draft);await refresh();}
    else if(session?.status==='active') {session={...session,updatedAt:now};await put(db,'sessions',session);}
    if (!current && !currentLesson) { notify('Spørsmålet er ikke tilgjengelig. Du kan starte en ny quiz.'); return; }
    sessionScreen = true; view='today';setHash('today');pushed=0; window.scrollTo(0,0);
  }
  // Continue any open quiz: the active one as it is, a set-aside one by swapping it in.
  async function continueSession(item) {
    await resumeSession(item.sessionId===session?.sessionId && session.status==='active' ? null : item);
  }
  // Ending a quiz early only drops its place in the queue; every answer given is already saved.
  async function closeSession(item) {
    const closedAt=new Date().toISOString();
    await transaction(db,['sessions'],tx=>{
      const store=tx.objectStore('sessions');
      store.put({...item,id:item.sessionId,status:'closed',closedAt});
      if(item.sessionId===session?.sessionId) store.put({...session,status:'closed',closedAt});
    });
    if(item.sessionId===session?.sessionId) session={...session,status:'closed',closedAt};
    await refresh();
    notify(`«${item.title || 'Quiz'}» er avsluttet. Svarene du ga, er lagret.`);
  }
  function reveal() {
    if (STRUCTURED_MODES.includes(current?.mode)) correct=gradeStructured(current,formatDraft,worldGraph?.neighbours).correct;
    else if (current?.mode === 'map') { correct = selectedRegion ? gradeMapSelection(selectedRegion,current.regionId) : null; const box=unionBox([regionBox(current.regionId),selectedRegion && selectedRegion!==current.regionId?regionBox(selectedRegion):null]); if(box) void tick().then(()=>quizMap?.flyTo(box,900)); }
    else if (current?.mode === 'timeline') correct = gradeTimeline(timelineOrder,current.timeline).correct;
    else if(current?.answerFormat==='explanation')correct=null;
    else if (current?.unitId && !['map','recognition'].includes(current.mode)) {const grade=gradeAnswer(current,answer,knownNames);correct=grade.correct;gradeNote=grade.note || '';}
    else if (!['map','recognition'].includes(current?.mode)) correct = answer.trim() ? checkAnswer(current,answer) : null;
    revealed = true;
  }
  function fallbackRating() {
    if (current?.answerFormat==='explanation' && current.rubric?.length) {
      const checked=current.rubric.filter(c=>formatDraft[c.id]).length;
      return correct===true?3:checked?2:1;
    }
    return correct===true?3:1;
  }
  function answerChoice(option) { if (revealed) return; answer=option.label; correct=option.correct; revealed=true; }
  // The map file has English names for most countries; the register has the Norwegian ones.
  const regionName = id => data.entities.find(e=>currentDataset?.id==='world' && e.iso3?.toLowerCase()===id)?.label || currentDataset?.regions.find(r=>r.id===id)?.label || id;
  function chooseRegion(id) { if (revealed || !id) return; selectedRegion = selectedRegion===id ? '' : id; }
  async function rate(rating) {
    const target=current, now=new Date();
    rating=effectiveRating(rating,{correct,learnedFirst,usedHint,mode:target.mode});
    const entry=session.queue[session.index];
    const result=scheduleReview(schedulingKey(target),currentState,rating,now);
    const event={id:`${session.sessionId}:${session.index}`,targetId:target.id,entityId:target.entityId || null,timestamp:now.toISOString(),rating,mode:target.mode,correct,usedHint,...(hintLevel?{hintLevel}:{}),learnedFirst,
      factId:factKey(target),claimIds:target.claimIds,evidenceKind:evidenceKind(target),answerFormat:target.answerFormat,assessment:target.answerFormat==='explanation' || selfApproved?'self':'answer',...(selfApproved?{selfApproved:true,typedAnswer:answer.trim()}:{}),reason:entry.reason,schedulerId:schedulingKey(target),sessionRetry:Boolean(entry.sessionRetry),nextDue:result.card.due,log:result.log,
      ...givenAnswer(target,{correct,answer,region:selectedRegion?{id:selectedRegion,label:regionName(selectedRegion)}:null,draft:formatDraft}),...(seenLately(memorySaved,target,now)?{nearAnswer:true}:{})};
    // A first answer always starts the long-term schedule, even in free practice; otherwise the card would never return.
    const practice=(session.practice || entry.sessionRetry || !movesPlan(now)) && Boolean(currentState);
    const saved=practice?{...event,practice:true,nextDue:null,log:null}:event, mirror={...result.card,id:legacyFactKey(target)};
    const applied=practice?await recordReview(db,null,saved):await recordReview(db,result.card,event,mirror);
    // Update memory directly; reading every store back after each answer made phones lag.
    if(applied){reviews=[...reviews,saved];if(!practice){const ids=new Set([result.card.id,mirror.id]);states=[...states.filter(s=>!ids.has(s.id)),result.card,...(mirror.id!==result.card.id?[mirror]:[])];}}
    session={...advanceSession(session,{id:target.id,rating,correct,learnedFirst,usedHint,mode:target.mode}),updatedAt:now.toISOString()};
    await transaction(db,['sessions'],tx=>{
      tx.objectStore('sessions').put(session);
      if(session.status==='completed') tx.objectStore('sessions').put({...session,id:session.sessionId,completedAt:now.toISOString()});
    });
    if(!applied || session.status==='completed') await refresh();
    if(session.status==='completed') keepSafe(true);
    await prepareQuestion();
  }
  // A copy of the history, a little later, so it never competes with an answer or an animation.
  let safeTimer;
  function keepSafe(refreshed = false) {
    clearTimeout(safeTimer);
    safeTimer = setTimeout(async () => {
      try {
        await safety?.daily(db,{refresh:refreshed});
        // Asked once there is something worth keeping; an app on the home screen is granted this without a question.
        if (reviews.length >= 10 && !await navigator.storage?.persisted?.()) { const asked=await safety?.note('persist'); if(!asked || Date.now()-new Date(asked.at)>30*86400000) await safety?.setNote('persist',{at:new Date().toISOString(),granted:Boolean(await navigator.storage?.persist?.())}); }
      } catch (failure) { if (db) await logEvent(db,'safety',failure?.message || String(failure),'error').catch(()=>{}); }
    }, 4000);
  }
  // A copy was brought in: everything is read again from the start.
  function copyBrought({mode,answers}) {
    clearTimeout(prefsTimer); prefsPending='';
    try{sessionStorage.setItem('atlas-brought',mode==='undo'?'Alt er som det var før.':`${mode==='merge'?'Kopien er slått sammen med det du hadde':'Kopien er hentet inn'}. Du har ${answers} svar.`);}catch{/* Only the message is lost. */}
    window.location.reload();
  }
  async function checkStorage() {
    const estimate = await navigator.storage?.estimate?.() || {};
    const persistent = await navigator.storage?.persisted?.();
    let cacheBytes=0, cachedFiles=0;
    for(const name of await caches.keys()) {
      if(!name.startsWith('atlas-release-')) continue;
      const cache=await caches.open(name);
      for(const request of await cache.keys()) {
        const response=await cache.match(request); cacheBytes+=(await response.arrayBuffer()).byteLength; cachedFiles++;
      }
    }
    storageInfo={...estimate,persistent,cacheBytes,cachedFiles};
    offlineReady=cachedFiles>0 && Boolean(data);
  }
  async function checkUpdates(manual = false) {
    // Safari can report navigator.onLine=false while the network works, so only a failed request counts as offline.
    if (offlineTest) { if(manual) notify('Du er frakoblet. Installert kunnskap er fortsatt tilgjengelig.'); return; }
    const prior=await get(db,'settings','updates');
    // Once an hour is enough, except right after an app update: new screens and new cards belong together.
    if(!manual && prior?.app===APP_VERSION && Date.now()-new Date(prior.checkedAt)<3600000) {lastUpdate=prior;return;}
    const started=Date.now();
    try {
      const response=await fetch('/knowledge/manifest.json',{cache:'no-store'});
      if(!response.ok) throw new Error('Oversikten over kunnskapspakker er utilgjengelig.');
      const manifest=await response.json();
      if(manifest.schemaVersion!==1 || !Array.isArray(manifest.packages))throw new Error('Dette formatet for kunnskapsoversikten støttes ikke.');
      let changed=0,bytes=0;
      for(const entry of manifest.packages) {
        if(typeof entry.url!=='string' || !entry.url.startsWith('/knowledge/') || !/^[a-f0-9]{64}$/.test(entry.hash))throw new Error('Ugyldige opplysninger om kunnskapspakken.');
        const existing=await get(db,'packages',entry.id);
        if(existing?.hash===entry.hash)continue;
        if(!existing && data)continue;
        const download=await fetch(entry.url,{cache:'no-store'});
        if(!download.ok)throw new Error('Nedlasting av kunnskapspakken mislyktes.');
        const text=await download.text();
        if(await contentHash(text)!==entry.hash)throw new Error('Kontroll av kunnskapspakken mislyktes. Tidligere innhold er beholdt.');
        const pkg=JSON.parse(text);
        if(pkg.id!==entry.id || pkg.version!==entry.version)throw new Error('Kunnskapspakken stemmer ikke med oversikten.');
        if(existing)await safety?.copy(db,{kind:'before',label:`Før nytt innhold ${pkg.version}`}).catch(()=>{/* The library is not personal; the status tells that the copy failed. */});
        await installPackage(db,pkg,{hash:entry.hash});
        bytes+=new TextEncoder().encode(text).length;changed++;
      }
      lastUpdate={id:'updates',app:APP_VERSION,checkedAt:new Date().toISOString(),status:'success',changed,bytes,durationMs:Date.now()-started};
      await put(db,'settings',lastUpdate);
      if(changed) {await restoreSourceContent();await refresh();}
      await logEvent(db,'updates',changed?'Kunnskapspakkene er oppdatert.':'Kunnskapen er oppdatert.','info',{changed,bytes});
      if(manual)notify(changed?'Innholdet er oppdatert.':'Kunnskapen din er oppdatert.');
    }catch(caught) {
      const failure=caught instanceof TypeError?new Error('Fikk ikke kontakt med nettet. Installert kunnskap er fortsatt tilgjengelig.'):caught;
      lastUpdate={id:'updates',app:APP_VERSION,checkedAt:new Date().toISOString(),status:'failed',message:failure.message,durationMs:Date.now()-started};
      await put(db,'settings',lastUpdate);await logEvent(db,'updates',failure.message,'error');
      if(manual)throw failure;
    }
  }
  async function validateKnowledge() {
    const failures=validatePackage(data);
    await logEvent(db,'validation',failures.length?'Validering av kunnskapen mislyktes.':'Kunnskapsnettverket er validert.',failures.length?'error':'info',{errors:failures});
    await refresh();notify(failures.length?failures.join(' '):'Alle kunnskapsreferanser og kilder er gyldige.');
  }
  async function applyUpdate() {
    if(sessionScreen && session?.status==='active')throw new Error('Fullfør eller sett økten på pause før du oppdaterer appen.');
    if(!registration?.waiting) {updateReady=false;return;}
    if(registration?.waiting) {
      if(session)await put(db,'sessions',{...session,draft:draftNow()});
      await safety?.copy(db,{kind:'before',label:'Før oppdatering av appen'}).catch(()=>{/* The update does not touch the history; the status tells that the copy failed. */});
      const waiting=registration.waiting;let reloaded=false;
      const reload=()=>{if(!reloaded){reloaded=true;window.location.reload();}};
      // Safari does not always report the controller change; the worker's own state and a timeout are fallbacks.
      navigator.serviceWorker.addEventListener('controllerchange',reload,{once:true});
      waiting.addEventListener('statechange',()=>{if(waiting.state==='activated')reload();});
      setTimeout(reload,4000);
      waiting.postMessage({type:'ACTIVATE'});
    }
  }
  async function offlineMode(enabled) {
    if(!navigator.serviceWorker.controller)throw new Error('Vent til frakoblet tilgang er klar. Last siden på nytt og prøv igjen.');
    navigator.serviceWorker.controller.postMessage({type:'OFFLINE_TEST',enabled});
    window.location.href=enabled?'/?offline-test=1':'/';
  }

  onMount(() => {
    let disposed=false;
    const route=()=>{
      const [hash,depth]=window.location.hash.slice(1).split('/'),before=view,swiped=!stepping && pushed>0;
      stepping=false;
      // Swiping back leaves the listening screen, which puts itself on pause.
      if(uiReady)listen=null;
      // Swiped back or forward through the pages of the encyclopedia.
      if(swiped && before==='atlas' && entry){
        const to=hash==='atlas'?Number(depth) || 0:0;
        if(to<trail.pages.length && (to || (trail.from?.view || 'atlas')===resolveRoute(hash))){pushed--;stepTo(to);return;}
      }
      view=resolveRoute(hash);
      if(view!=='atlas' || !swiped)pushed=view===before?pushed:0;
      if(view==='atlas' && entry && Number(depth)!==trail.pages.length)history.replaceState(history.state,'',`#atlas/${trail.pages.length}`);
      // Another part of the app opens at its top, not at the scroll position of the page left behind.
      if(uiReady && view!==before){scrollTurn++;window.scrollTo(0,0);}
      if(view!=='today')sessionScreen=false;
      error='';
    };
    // Reopen where the learner left off. A link with its own #route wins over the saved view.
    let ui=null;
    try{ui=readUiState(localStorage);}catch{/* No saved place; start on I dag. */}
    if(ui){
      ({atlasTab,meTab,progressTab,query,trail,lexicon,passed}=ui);lastGame=ui.gameCard;training=ui.training;trainingInfo=ui.trainingCard;if(ui.listen.mode)listen={mode:ui.listen.mode,ids:ui.listen.ids};if(ui.listen.card)listenInfo={mode:ui.listen.mode,ids:ui.listen.ids,card:{id:ui.listen.card},answered:false};
      quizCollection=ui.quiz.collection;quizLevel=ui.quiz.level;quizMode=ui.quiz.mode;timelineState=ui.timeline;album=ui.album;gameOpen=ui.game;
      if(!window.location.hash.slice(1))history.replaceState(null,'',`#${ui.view}`);
    }
    // A quiz-off saved on the phone is the exact activity to return to, whatever else was open.
    let quizoffSaved=false;
    try{quizoffSaved=Boolean(localStorage.getItem(QUIZOFF_KEY));}catch{/* No saved game. */}
    if(quizoffSaved)history.replaceState(null,'','#quizoff');
    // A join link (?quizoff=CODE) opens the Quiz-off tab on joining that game, once: the parameter is removed so a reload does not join again.
    if(new URLSearchParams(window.location.search).has(INVITE_PARAM)){quizoffInvite={code:codeFromUrl(window.location.search)};history.replaceState(null,'',`${window.location.pathname}${withoutInvite(window.location.search)}#quizoff`);}
    route(); window.addEventListener('hashchange',route);
    const tabAgain=event=>{if(event.detail===view && !sessionScreen){quizSetup=false;trail=emptyTrail();pushed=0;query='';searching=false;album={set:'',card:''};gameOpen='';}};
    window.addEventListener('atlas-tab-again',tabAgain);
    // A tab that is tapped is not a swipe back, so an open page stays open behind it.
    const tabTapped=event=>{const tab=event.target.closest?.('[data-nav]')?.dataset.nav;if(tab && window.location.hash!==`#${tab}`)stepping=true;};
    document.addEventListener('click',tabTapped,true);
    if(ui && view===ui.view){quizSetup=ui.quizSetup && view==='today';restoreScroll=quizoffInvite || (ui.game && view==='spill')?0:ui.scrollY;if(restoreScroll && entry && view==='atlas')trail={...trail,pages:[...trail.pages.slice(0,-1),{...entry,y:restoreScroll}]};}
    uiReady=true;
    let scrollTimer;
    const onScroll=()=>{if(!scrollTimer)scrollTimer=setTimeout(()=>{scrollTimer=undefined;scrollY=Math.round(window.scrollY);},300);};
    const onHide=()=>{if(document.visibilityState==='hidden'){scrollY=Math.round(window.scrollY);keepUiState();flushPreferences();}};
    window.addEventListener('scroll',onScroll,{passive:true});document.addEventListener('visibilitychange',onHide);window.addEventListener('pagehide',onHide);
    offlineTest=new URLSearchParams(window.location.search).has('offline-test');
    installed=window.matchMedia('(display-mode: standalone)').matches || Boolean(navigator.standalone);
    const prompt=event=>{event.preventDefault();installPrompt=event;};
    window.addEventListener('beforeinstallprompt',prompt);
    const refreshContent=()=>{if(db){void checkUpdates().catch(failure=>recordError('updates',failure));void checkAppUpdate();}};
    const timer=setInterval(()=>{if(document.visibilityState==='visible')void checkAppUpdate();},APP_CHECK_INTERVAL);
    // The daily plan depends on the time of day; a home-screen app can stay open overnight.
    const tickClock=()=>{clock=Date.now();};const clockTimer=setInterval(tickClock,60000);
    const visible=()=>{if(document.visibilityState==='visible'){tickClock();if(db && !loading)void checkConnection().then(refreshContent);}};
    const connectionChanged=()=>{if(db){void checkUpdates().catch(failure=>recordError('updates',failure));void checkAppUpdate(true);}};
    window.addEventListener('online',connectionChanged);window.addEventListener('offline',connectionChanged);document.addEventListener('visibilitychange',visible);
    const unhandled=event=>{if(db)void logEvent(db,'unhandled',String(event.reason?.message || event.reason),'error').catch(()=>{});};
    window.addEventListener('unhandledrejection',unhandled);
    const slowTimer=setTimeout(()=>{slowStart=true;},12000);
    const boot=async()=>{
      try {
        if(startsInRow()>=STARTS_LIMIT)throw new SafetyStop('crash','Oppstarten ble ikke ferdig de siste gangene.');
        const [opened,made]=await Promise.allSettled([connect(),createSafety({app:APP_VERSION})]);
        safety=made.value || null;
        if(opened.status==='rejected')throw new SafetyStop('storage',opened.reason?.message || String(opened.reason));
        setRoomMaker(()=>safety?.makeRoom());
        // The history comes first and is checked. Nothing below may make it look empty.
        const health=await safety.examine(db,{schedule:scheduleReview});
        missingAnswers=health.missing;showHistory(health.stores);memorySaved=health.stores.settings.find(item=>item.id===MEMORY_ID) || null;
        await safety.mendPlace();
        await safety.newRelease(db);
        prefs=readPreferences(health.stores.settings.find(item=>item.id==='preferences'),DEFAULT_PREFERENCES);
        prefsReady=true;
        document.documentElement.dataset.theme=prefs.theme;
        // A library that cannot be read is installed again; it holds nothing personal.
        const library=async()=>(await all(db,'packages'))[0] || null;
        try{data=await library();if(data && !Array.isArray(data.targets))throw new Error('Kunnskapsbiblioteket er skadet.');}catch{await reinstallLibrary(db);data=await library();}
        if(!data || data.language !== 'nb') {await checkUpdates(true);data=(await all(db,'packages'))[0] || null;}
        else if(['1.1.2','1.0.1','1.0.2','1.1.0','1.1.1','1.2.0','2.1.0'].includes(data.version) || !data.curriculum || !data.perspectives) {try{await checkUpdates(true);data=(await all(db,'packages'))[0] || data;}catch{/* Keep the installed package usable offline. */}}
        if(!data)throw new Error('Koble til nettet én gang for å installere kunnskapsbiblioteket.');
        // Pictures and maps make some questions possible; without them the rest of the app works.
        const file=async url=>{try{const response=await fetch(url);return response.ok?await response.json():null;}catch{return null;}};
        baseMedia=await file('/knowledge/media.json') || [];
        await restoreSourceContent();
        const mapFiles=await Promise.all(['world','norway'].map(id=>file(`/maps/${id}.json`)));
        maps=mapFiles.filter(Boolean);
        if(maps.length<mapFiles.length)error='Kartene kunne ikke hentes. Spørsmål med kart er borte til du åpner Atlas med nett.';
        await refresh();session=savedSessions.find(item=>item.id==='active') || null;
        // Without the maps their questions are only away for now, so a saved session is left as it is.
        const pruned=maps.length===mapFiles.length?dropRetired(session,entryExists):session;if(pruned!==session){session=pruned;await put(db,'sessions',session);}
        const journal=readJournal(localStorage,session);
        await prepareQuestion(journal?.draft || session?.draft);
        if(journal?.view===view){sessionScreen=Boolean(journal.screen && ['active','completed'].includes(session?.status));}
        if('serviceWorker' in navigator && !import.meta.env.DEV) {
          registration=await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});
          updateReady=Boolean(registration.waiting);
          registration.addEventListener('updatefound',()=>{
            const worker=registration.installing;
            worker?.addEventListener('statechange',()=>{if(worker.state==='installed' || worker.state==='activated')updateReady=Boolean(registration.waiting);});
          });
        }
        appChecker=createAppUpdateChecker({
          fetchVersion:async()=>{if(offlineTest)throw new Error('Koble til nettet for å sjekke oppdateringer.');const response=await fetch('/version.json',{cache:'no-store',signal:AbortSignal.timeout(10000)});if(response.headers.get(OFFLINE_HEADER))throw Object.assign(new Error('Fikk ikke kontakt med nettet.'),{offline:true});if(!response.ok)throw new Error('Kunne ikke sjekke appversjonen. Prøv igjen.');return response.json();},
          getRegistration:()=>registration,
          onStatus:status=>{if(disposed)return;appCheck=status;if(status.state==='ready')updateReady=true;if(!offlineTest && status.state!=='checking')reportStatus(status.offline?'Uten nett':'');}
        });
        reportStatus(offlineTest?'Frakoblet test':'');
        void checkAppUpdate();
        lastUpdate=await get(db,'settings','updates');
        void checkUpdates().catch(failure=>recordError('updates',failure));
      }catch(failure){
        // Without a library there is nothing to rescue from: the page asks for the network. Everything else goes to the rescue screen.
        if(db && !data && !(failure instanceof SafetyStop) && !reviews.length && !states.length && !(await safety?.list())?.length)await recordError('startup',failure);
        else{if(db)await logEvent(db,'startup',failure?.message || String(failure),'error').catch(()=>{});if(!disposed)stopped=failure instanceof Error?failure:new Error(String(failure));return;}
      }
      finally{clearTimeout(slowTimer);if(!disposed && !stopped)loading=false;}
      if(disposed)return;
      await tick();
      // The first screen is drawn: this start counts as finished.
      requestAnimationFrame(()=>setTimeout(()=>{if(!disposed && !stopped)startFinished();},300));
      if(data)keepSafe();
      try{const brought=sessionStorage.getItem('atlas-brought');if(brought){sessionStorage.removeItem('atlas-brought');notify(brought);}}catch{/* Only a message. */}
      if(!disposed && restoreScroll && !sessionScreen)scrollBack(restoreScroll);
    };
    void boot();
    return ()=>{disposed=true;clearTimeout(slowTimer);clearTimeout(safeTimer);setRoomMaker(null);safety?.close();clearInterval(timer);clearInterval(clockTimer);window.removeEventListener('hashchange',route);window.removeEventListener('atlas-tab-again',tabAgain);document.removeEventListener('click',tabTapped,true);window.removeEventListener('scroll',onScroll);document.removeEventListener('visibilitychange',onHide);window.removeEventListener('pagehide',onHide);window.removeEventListener('beforeinstallprompt',prompt);window.removeEventListener('online',connectionChanged);window.removeEventListener('offline',connectionChanged);document.removeEventListener('visibilitychange',visible);window.removeEventListener('unhandledrejection',unhandled);db?.close();};
  });
</script>

<svelte:head><title>Atlas · Quiz</title></svelte:head>

{#snippet sessionTop()}
<div class="s-top">
  <button class="s-back" onclick={()=>sessionScreen=false} aria-label="Pause økten og gå tilbake"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>Pause</span></button>
</div>
<div class="s-progress" role="group" aria-label="Fremgang i quizen">
  <div class="s-progress-line">
    <div class="s-steps" role="progressbar" aria-label="Fullførte spørsmål" aria-valuemin="0" aria-valuemax={session.queue.length} aria-valuenow={session.index}>{#each session.queue as item,i}<span class:done={i<session.index} class:independent={session.results[i]?.correct===true && !session.results[i]?.usedHint && !session.results[i]?.learnedFirst} class:active={i===session.index} aria-hidden="true"></span>{/each}</div>
    <span class="s-count"><strong>{session.index}</strong>/{session.queue.length}<span class="sr-only"> fullført, {session.queue.length-session.index} igjen</span></span>
  </div>
  {#if progressNote.length}<p class="s-progress-note">{progressNote.join('\u00a0· ')}</p>{/if}
</div>
{/snippet}

<main id="main-view" tabindex="-1">
  {#if error}<div class="banner error" role="alert"><p>{error}</p><button class="quiet" onclick={()=>error=''}>Lukk</button></div>{/if}
  {#if offlineTest}<div class="banner warm stacked" role="status"><div><p class="eyebrow">NETTVERKET ER AVSLÅTT FOR APPEN</p><p class="muted">Frakoblet test: innhold hentes bare fra det som er lagret på enheten.</p></div><button class="secondary sm" onclick={()=>run(()=>offlineMode(false))}>Avslutt frakoblet test</button></div>{/if}
  {#if updateReady && !sessionScreen && !quizoffInfo?.inGame && !playing && !(view==='atlas' && entry) && !(view==='me' && training)}<div class="banner" role="status"><div><p><strong>En ny utgave er klar.</strong></p><p class="muted">Fremgangen beholdes.</p></div><button class="primary sm" disabled={busy} onclick={()=>run(applyUpdate)}>Oppdater appen</button></div>{/if}
  {#if loading}
    <section class="hero"><h1>Laster quiz…</h1></section><div class="card skeleton" aria-busy="true"><span></span><span></span></div>{#if slowStart}<p class="muted">Det tar lengre tid enn vanlig. Første gang hentes hele kunnskapsbiblioteket.</p><button class="secondary" onclick={()=>stopped=new SafetyStop('crash','Oppstarten tok for lang tid.')}>Få hjelp</button>{/if}
  {:else if !data}
    <section class="hero"><h1>Koble til nettet</h1><p class="lead">Last ned spørsmålene for å komme i gang.</p><button class="primary" onclick={()=>window.location.reload()}>Prøv igjen</button></section>
  {:else if view === 'today'}
    {#if sessionScreen && session?.status === 'completed'}
      {@const answered=session.results.filter(r=>!r.lesson)}
      {@const touched=[...new Set(session.queue.map(q=>q.unitId).filter(Boolean))]}
      {@const back=openList[0]}
      <div class="session-view s-summary">
        <header class="s-summary-head"><p class="eyebrow">{session.title || 'Økt'}</p><h1>Økten er ferdig</h1><p class="s-sub">{new Set(answered.map(r=>r.id)).size} spørsmål · {answered.length} svar</p></header>
        <div class="s-results" role="group" aria-label="Resultat av økten"><span><strong>{outcome.independent}</strong>uten hjelp</span><span><strong>{outcome.supported}</strong>med støtte</span><span><strong>{outcome.retry}</strong>øv videre</span></div>
        {#if chestsOn && chestKit}<chestKit.Notice record={chestRecord} sessionId={session.sessionId} onopen={id=>openChestId=id} />{/if}
        {#if touched.length && coreProgress}<section class="s-topics"><h2 class="s-label">Emnene dine</h2>{#each touched as id}{@const row=coreProgress.units.get(id)}{#if row}<button class="s-unit" data-status={row.status} onclick={()=>openUnit(id)}><span class="s-dot" aria-hidden="true"></span><span class="s-unit-text"><strong>{unitTitle(id)}</strong><small>{UNIT_STATUS[row.status].label} · {row.correct} av {row.total} riktig sist</small><span class="s-bar-track"><span style={`width:${Math.round(100*row.correct/row.total)}%`}></span></span></span><svg class="s-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg></button>{/if}{/each}</section>{/if}
        <div class="s-end-actions">{#if retryIds.length}<button class="primary" onclick={()=>run(()=>beginSession('mixed',{targetIds:retryIds,level:0,title:'Øv videre'}))}>Øv på {retryIds.length} kort igjen</button>{/if}
        {#if back}<button class={retryIds.length?'secondary':'primary'} onclick={()=>run(()=>continueSession(back))}>{isDaily(back)?'Tilbake til dagens kapittel':`Tilbake til ${back.title || 'quizen'}`}<small class="s-end-note">{isDaily(back) && back.chapter?.title?`${back.chapter.title} · `:''}{doneLabel(back)}</small></button>{/if}
        {#if data.curriculum && !session.objective && selection.queue.length}<button class={retryIds.length || back?'secondary':'primary'} onclick={()=>run(()=>beginSession(null,session.scope?.unitId?{...session.scope,unitMode:'learn'}:null))}>{isDaily(session)?'Ta et ekstra kapittel':'Lær mer'}</button>{:else if session.objective}<button class="secondary" onclick={()=>run(()=>beginSession(session.objective || 'mixed',session.scope))}>Ta en quiz til</button>{/if}
        <button class="quiet" onclick={()=>sessionScreen=false}>Ferdig for nå</button></div>
      </div>
    {:else if sessionScreen && currentLesson}
      <div class="session-view s-lesson-view">
        {@render sessionTop()}
        <section class="s-exercise lesson-step">
          <p class="eyebrow">Nytt emne · {domainTitle(currentLesson.domainId)}</p>
          <h1 class="s-lesson-title">{currentLesson.title}</h1>
          {#each currentLesson.lesson as paragraph}<p class="s-lesson-text">{paragraph}</p>{/each}
          <div class="s-keys"><h2 class="s-label">Dette skal sitte</h2><ul class="s-key-list">{#each currentLesson.keyPoints as point}<li>{point}</li>{/each}</ul></div>
          <p class="s-meta">Spørsmålene om emnet kommer etter hvert i økten, og igjen de neste dagene.</p>
        </section>
        <div class="s-bar"><button class="primary" disabled={busy} onclick={()=>run(finishLesson)}>Videre</button></div>
      </div>
    {:else if sessionScreen && current}
      <div class="session-view s-quiz" data-mode={current.mode} class:is-revealed={revealed}>
      {@render sessionTop()}
      {#if !session.difficultyPolicy && current.difficulty===5}<div class="s-alert"><p>Denne eldre quizen inneholder avanserte spørsmål.</p><button class="secondary" onclick={()=>run(()=>beginSession('mixed',{collectionId:current.collectionIds[0],depth:'foundation',title:titleFor(current.collectionIds[0])}))}>Start på grunnlag</button></div>{/if}
      <section class="s-exercise" class:s-asking={!revealed}>{#if session.queue[session.index]?.sessionRetry}<p class="s-retry">Nytt forsøk · hent fram svaret uten hjelp</p>{/if}<p class="eyebrow s-eyebrow">{#if session.queue[session.index]?.reason===PERSPECTIVE_REASON}Perspektiv · {perspectiveLabel(current)}{:else if current.unitId}{unitTitle(current.unitId)} · {STEP_LABELS[current.step]}{:else}Nivå {current.level} · {modeLabel(current.mode)}{/if}</p>{#if introduction}<div class="s-intro"><h1>Kort fortalt</h1><p>{current.snapshot}</p>{#if currentObjective}<p class="s-meta">{currentObjective.introduction}</p>{/if}<button class="primary" onclick={()=>{introduction=false;learnedFirst=true;}}>Prøv spørsmålet</button></div>{:else}<h1 class="s-question" class:is-answered={revealed}>{current.prompt}</h1>{#if current.visual?.flag}<Flag iso2={current.visual.flag} size="large" label="Flagget du skal kjenne igjen" />{/if}
        {#if !revealed}
        {#if session.queue[session.index]?.support?.length}<details class="s-disclosure s-support"><summary>Holdepunkter før du prøver</summary>{#each session.queue[session.index].support as item}<p><strong>{item.title}</strong></p><p>{item.text}</p>{/each}<p class="s-meta">Du kan utforske videre selv om dette er nytt.</p></details>{/if}
        {#if questionSupport(current) && !revealed && !currentArtwork}<p class="s-context">{questionSupport(current)}</p>{/if}
        {#if currentArtwork}<figure class="artwork-figure"><img src={currentArtwork.url} alt={revealed?currentArtwork.title:'Bildet du skal undersøke'} width={currentArtwork.width} height={currentArtwork.height}><figcaption class="s-meta">{revealed?currentArtwork.title:'Se nøye på motivet før du svarer.'}</figcaption></figure>{/if}
        {/if}
        {#if STRUCTURED_MODES.includes(current.mode)}
          {#key current.id}<StructuredQuiz target={current} bind:draft={formatDraft} {revealed} dataset={maps.find(m=>m.id===(current.datasetId || 'world'))} graph={worldGraph} />{/key}
        {:else if current.mode === 'map' && currentDataset}
          {#key current.id}<PanZoomMap bind:this={quizMap} base={currentDataset.viewBox} bind:view={mapView} label={`${currentDataset.title}: finn stedet. Dra for å flytte, knip eller dobbelttrykk for å zoome, trykk for å velge.`} className="quiz-map" onTap={({region})=>chooseRegion(region)}>
            {#each currentDataset.regions as region}<path d={region.path} data-region={region.id} class:selected={selectedRegion===region.id} class:wrong={revealed && selectedRegion===region.id && region.id!==current.regionId} class:correct={revealed && region.id===current.regionId} fill-rule="evenodd" />{/each}
          </PanZoomMap>{/key}
          <p class="s-meta s-note">{revealed?'':selectedRegion?'Valgt. Trykk på et annet område for å endre, eller kontroller svaret.':'Dra for å flytte og knip for å zoome. Trykk på stedet du tror er riktig.'}</p>
          <details class="s-disclosure map-source"><summary>Kartkilde</summary><p class="s-meta">{currentDataset.source.attribution || currentDataset.source.title} <a class="source-link" href={currentDataset.source.licenseUrl || currentDataset.source.url} target="_blank" rel="noreferrer">{currentDataset.source.license}</a></p></details>
        {:else if current.mode === 'outline' && currentDataset}
          <div class="map-board outline-board"><svg viewBox={outlineBox} role="img" aria-label="Geografisk omriss uten navn"><path d={currentDataset.regions.find(r=>r.id===current.regionId).path} fill-rule="evenodd"/></svg></div>
          <p class="s-meta">{currentDataset.source.attribution || currentDataset.source.title}</p>
        {:else if current.mode === 'timeline'}
          <SortableList bind:items={timelineOrder} disabled={revealed} label="Hendelser i rekkefølge, tidligst øverst" startLabel="Tidligst" endLabel="Senest" itemClass={(item,i)=>revealed?(item.year===[...timelineOrder].map(x=>x.year).sort((a,b)=>a-b)[i]?'is-right':'is-wrong'):''}>{#snippet row(item)}<span>{item.label}</span>{#if revealed}<small class="muted">{item.display ?? formatYear(item.year)}</small>{/if}{/snippet}</SortableList>
        {/if}
        {#if !revealed}
          {#if current.mode === 'recognition'}
            {@const options=makeRecognitionOptions(current.options ? current : data.targets.find(t=>t.id===current.baseId),data.targets,4,recognitionIndex)}
            {@const removed=removesOption(current,hintLevel)?removedOption(current,options):null}
            <div class="s-choices" role="group" aria-label="Svaralternativer">{#each options as option,i}<button class="s-choice" class:is-removed={option.id===removed} disabled={option.id===removed} aria-label={option.id===removed?`${option.label}, fjernet av hintet`:undefined} onclick={()=>answerChoice(option)}><span class="s-choice-key" aria-hidden="true">{'ABCD'[i] || i+1}</span><span class="s-choice-label">{option.label}</span></button>{/each}</div>
          {:else if !STRUCTURED_MODES.includes(current.mode) && current.mode !== 'map' && current.mode !== 'timeline'}
            <form class="s-form" onsubmit={event=>{event.preventDefault();reveal();}}><label class="s-field-label" for="recall">{answerStyle.label}</label>{#if answerStyle.extended}<textarea id="recall" class="textarea recall-long s-input" bind:value={answer} rows="3" placeholder={answerStyle.placeholder} autocomplete="off"></textarea>{:else}<input id="recall" class="input recall-short s-input" class:recall-year={['numeric','decimal'].includes(answerStyle.inputMode)} bind:value={answer} inputmode={answerStyle.inputMode} placeholder={answerStyle.placeholder} autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done">{/if}<button class="primary" type="submit">{answer.trim()?'Kontroller svaret':'Vis svaret'}</button></form>
          {/if}
          {#if hintLevel}<div class="s-hint" role="status">{#each hints.slice(0,hintLevel) as text,i}<p><span class="s-hint-step">Hint {i+1}</span> {text}</p>{/each}</div>{/if}
          <div class="s-help"><button class="quiet" onclick={()=>{learnedFirst=true;correct=null;revealed=true;}}>Jeg vil lære dette først</button>
          {#if hintLevel < hints.length}<button class="quiet" onclick={nextHint}>{hintLevel?'Mer hjelp':'Hint'}</button>{/if}</div>
          {#if STRUCTURED_MODES.includes(current.mode) || current.mode === 'timeline' || current.mode === 'map'}
            <div class="s-bar">
              {#if current.mode === 'map'}<button class="quiet" onclick={()=>{selectedRegion='';reveal();}}>Vis meg stedet</button>{/if}
              {#if STRUCTURED_MODES.includes(current.mode)}<button class="primary" disabled={!structuredReady(current,formatDraft)} onclick={reveal}>Kontroller svaret</button>{/if}
              {#if current.mode === 'timeline'}<button class="primary" onclick={reveal}>Kontroller rekkefølgen</button>{/if}
              {#if current.mode === 'map'}<button class="primary" disabled={!selectedRegion} onclick={reveal}>Kontroller svaret</button>{/if}
            </div>
          {/if}
          <details class="s-disclosure difficulty-note"><summary>Nivå {current.level} · {levelName(current.level)}</summary><div class="axis-bars">{#each AXES as axis}<div class="axis-row"><span>{axis.label}</span><span class="axis-meter" aria-hidden="true">{#each [1,2,3] as step}<i class:on={step<=current.profile[axis.id]}></i>{/each}</span><small>{axis.steps[current.profile[axis.id]-1]}</small></div>{/each}</div><p class="s-meta">{profileSummary(current.profile)}</p></details>
        {/if}
        {#if revealed}
          <div class="s-feedback" class:is-right={correct===true} class:is-wrong={correct===false}>
            <p class="s-verdict">{#if correct===true}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>{:else if correct===false}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>{:else}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4.5h10v15l-5-3.5-5 3.5z"/></svg>{/if}<span>{selfApproved?'GODKJENT AV DEG':correct===true?'RIKTIG':correct===false?'IKKE HELT':'SVARET'}</span></p>
            <h2 id="answer-heading" class="s-answer" class:is-long={String(current.answer ?? '').length>48} tabindex="-1"><span class="sr-only">{selfApproved?'Godkjent av deg. Svaret er: ':correct===true?'Riktig. ':correct===false?'Ikke helt. Riktig svar: ':'Svaret: '}</span>{current.mode==='matching'?'De riktige parene':current.answer}</h2>
            {#if gradeNote}<p class="s-meta s-grade-note">{gradeNote}</p>{/if}
            {#if correct===false && answer.trim() && current.mode!=='timeline' && !STRUCTURED_MODES.includes(current.mode) && current.answerFormat!=='explanation'}<div class="s-yours"><p>Du {current.mode==='recognition'?'valgte':'skrev'}: <strong>{answer}</strong></p>{#if current.mode==='recall'}<button class="quiet override" onclick={()=>{correct=true;selfApproved=true;gradeNote='Du godkjente svaret ditt selv. Det lagres som egenvurdering.';}}>Godkjenn svaret mitt</button>{/if}</div>{#if current.mode==='recall'}<p class="s-meta s-override-hint">Mente du det samme med andre ord? Da kan du godkjenne svaret selv.</p>{/if}{/if}
            {#each hooksFor(memorySaved,current) as hook}<div class="s-yours"><p>Huskeregelen din: <strong>{hook}</strong></p></div>{/each}
            {#if selfApproved}<div class="s-yours"><p>Du skrev: <strong>{answer}</strong></p><button class="quiet override" onclick={()=>{correct=false;selfApproved=false;gradeNote='';}}>Angre godkjenningen</button></div>{/if}
            {#if current.mode==='matching'}<ul class="pair-answers">{#each current.pairs as pair}<li>{pair.label} <strong>{pair.answer}</strong></li>{/each}</ul>{/if}
            {#if current.mode==='border-walk'}{@const result=gradeStructured(current,formatDraft,worldGraph.neighbours)}<p class="s-meta">{result.arrived && result.valid?`Du krysset ${result.crossings} grenser. Korteste rute krysser ${result.shortest}.`:'Ruten nådde ikke målet.'}</p>{/if}
            {#if current.mode==='arrows'}{@const result=gradeStructured(current,formatDraft)}<p class="s-meta">Retning: {result.directionCorrect?'riktig':'må øves'} · År: {result.yearCorrect?'riktig':'må øves'}</p>{/if}
            <p class="s-explain">{explanationContext.explanation}</p>
            {#each explanationContext.uncertainty as note}<p class="s-meta">{note}</p>{/each}
            {#if current.answerFormat==='explanation'}<fieldset class="s-rubric"><legend>Sammenlign med svaret ditt</legend><p><strong>Svaret ditt:</strong> {answer || 'Du skrev ikke noe svar.'}</p><p class="s-meta">Vurder innholdet, ikke om du brukte samme ord. Dette lagres som egenvurdering.</p>{#each current.rubric || [] as criterion}<label class="s-check"><input type="checkbox" disabled={!answer.trim()} checked={Boolean(formatDraft[criterion.id])} onchange={event=>{formatDraft={...formatDraft,[criterion.id]:event.currentTarget.checked};correct=Boolean(answer.trim()) && current.rubric.every(c=>formatDraft[c.id]);}}><span>{criterion.text}</span></label>{/each}</fieldset>{/if}
          </div>
          {#if currentArtwork}<figure class="artwork-figure"><img src={currentArtwork.url} alt={`${currentArtwork.title} av ${currentArtwork.artist}`} width={currentArtwork.width} height={currentArtwork.height} /></figure>{/if}
          <div class="s-more">
          {#if currentUnit}<details class="s-disclosure s-context-details"><summary>Om emnet: {currentUnit.title}</summary>{#each currentUnit.lesson as paragraph}<p>{paragraph}</p>{/each}<ul class="s-key-list">{#each currentUnit.keyPoints as point}<li>{point}</li>{/each}</ul></details>{#if currentArtwork}<details class="s-disclosure s-context-details"><summary>Om bildet og bildekilden</summary><p>{currentArtwork.context}</p><p class="s-meta">{currentArtwork.credit} · <a href={currentArtwork.sourceUrl} target="_blank" rel="noreferrer">Bildekilde</a> · <a href={currentArtwork.licenseUrl} target="_blank" rel="noreferrer">Lisens og bruk</a></p></details>{/if}{/if}
          {#if !current.unitId && (current.snapshot || current.followUp || currentArtwork || connections.length)}<details class="s-disclosure s-context-details"><summary>Fordypning og forbindelser</summary>{#if current.snapshot}<p>{current.snapshot}</p>{/if}{#if current.followUp}<p>{current.followUp}</p>{/if}{#if currentArtwork}<details class="s-disclosure"><summary>Om bildet og bildekilden</summary><p>{currentArtwork.context}</p><p class="s-meta">{currentArtwork.credit} · <a href={currentArtwork.sourceUrl} target="_blank" rel="noreferrer">Bildekilde</a> · <a href={currentArtwork.licenseUrl} target="_blank" rel="noreferrer">Lisens og bruk</a></p></details>{/if}{#if connections.length}<details class="s-disclosure"><summary>Les videre ({connections.length})</summary>{#each connections as relation}<p>{relation.context}</p><small class="s-meta">{relation.practiced?'Du har øvd på':'Et nytt holdepunkt:'} {relation.label}</small>{#if relation.evidenceStatus!=='documented'}<p class="s-meta">{relation.evidenceStatus==='disputed'?'Forbindelsen er omstridt.':'Forbindelsen er usikker.'}</p>{/if}{#each relation.sourceIds as sourceId}{@const source=sourceFor(sourceId)}{#if source}<a class="source-link" href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>{/if}{/each}{/each}</details>{/if}</details>{/if}
          <details class="s-disclosure"><summary>Kilder</summary>{#each (current.sources || []) as source}<a class="source-link" href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>{/each}{#each current.sourceIds as sourceId}{@const source=sourceFor(sourceId)}{#if source}<a class="source-link" href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>{/if}{/each}</details>
          </div>
          {#if usedHint || learnedFirst || selfApproved || correct!==true || session.practice || session.queue[session.index]?.sessionRetry || !movesPlan(new Date())}
            <p class="s-next-note">{selfApproved?'Lagres som riktig etter egenvurdering':retryNote(fallbackRating()) || (session.queue[session.index]?.sessionRetry?'Lagret som øving i denne quizen':!session.practice && !movesPlan(new Date())?'Lagres som øving. Kortet er nylig svart på eller vist, så neste repetisjon flyttes ikke':'Svar uten hjelp lagres som riktig')}</p>
            <div class="s-bar"><button class="primary" disabled={busy} onclick={()=>run(()=>rate(fallbackRating()))}>Neste</button></div>
          {:else}
            <p class="s-next-note">Neste repetisjon {whenLabel(intervals[3])}</p>
            <div class="s-bar s-bar-rate"><button class="s-rate" disabled={busy} onclick={()=>run(()=>rate(2))}>Var usikker</button><button class="primary" disabled={busy} onclick={()=>run(()=>rate(3))}>Neste</button><button class="s-rate" disabled={busy} onclick={()=>run(()=>rate(4))}>Satt lett{#if whenLabel(intervals[4])!==whenLabel(intervals[3])}<small>{whenLabel(intervals[4])}</small>{/if}</button></div>
          {/if}
        {/if}
      {/if}</section>
      </div>
    {:else}
      {#snippet resumeCard(item)}
        <div class="t-chapter t-resume"><p class="eyebrow">{item.sessionId===session?.sessionId?'Påbegynt':'Satt til side'}</p><h2>{item.title || 'Quiz'}</h2><p class="t-sub">{doneLabel(item)}</p>
          <div class="t-actions"><button class="primary" disabled={busy} onclick={()=>run(()=>continueSession(item))}>Fortsett der du var</button><button class="quiet" disabled={busy} onclick={()=>run(()=>closeSession(item))}>Avslutt quizen</button></div></div>
      {/snippet}
      <div class="today">
      {#if !quizSetup}<header class="t-head"><p class="eyebrow">{new Date(clock).toLocaleDateString('nb-NO',{weekday:'long',day:'numeric',month:'long'})}{#if streak>1}{` · ${streak} dager på rad`}{/if}</p><div class="t-title-row"><h1>{dailyDone?'Dagens økt er gjort':reviewedToday?'Godt i gang':'I dag'}</h1>{#if reviewedToday}<span class="t-meta">{reviewedToday} svar i dag</span>{/if}</div>{#if dailyDone}<p class="t-lead">Du kan stoppe her. Det du har svart på, kommer tilbake når det er tid for repetisjon. Mer i dag er frivillig.</p>{/if}</header>
      {#if !quizSetup && chestsOn && chestKit}<chestKit.Notice record={chestRecord} onopen={id=>openChestId=id} />{/if}
      {#if !quizSetup && safety && reviews.length>=REMIND_ANSWERS}{#await import('../lib/safety/Reminder.svelte') then {default: Reminder}}<Reminder {safety} {db} {reviews} />{:catch}{''}{/await}{/if}
      {#if resumeFirst}{@render resumeCard(otherOpen[0])}{/if}
      {#if data.curriculum}
        {@const plan=dailyPlan}
        {@const fresh=plan.filter(q=>q.target && !['Due review',PERSPECTIVE_REASON].includes(q.reason))}
        {@const chapter=todayChapter}
        <div class="t-chapter">
          {#if todaysDaily}
            {@const mix=todaysMix}
            {@const begun=todaysDaily.index>0}
            <p class="eyebrow">{dailyDone?'Ekstra kapittel · frivillig':'Dagens kapittel'}{todaysDaily.sessionId!==session?.sessionId && begun?' · satt til side':''}</p><h2>{todaysDaily.chapter?.title || 'Dagens økt'}</h2>
            {#if begun}
              <div class="t-progress" role="progressbar" aria-label="Fremgang i økten" aria-valuemin="0" aria-valuemax={todaysDaily.queue.length} aria-valuenow={todaysDaily.index}><span style={`width:${Math.round(100*todaysDaily.index/todaysDaily.queue.length)}%`}></span></div>
              <p class="t-sub">{doneLabel(todaysDaily)} · {todaysDaily.queue.length-todaysDaily.index} igjen</p>
            {:else}
              <div class="t-counts"><span><strong>{mix.review}</strong>{mix.review===1?'repetisjon':'repetisjoner'}</span><span><strong>{mix.fresh}</strong>nye kort</span><span><strong>{mix.perspective}</strong>{mix.perspective===1?'perspektiv':'perspektiver'}</span></div>
              <p class="t-sub">Ikke startet ennå{mix.lesson?`, begynner med ${mix.lesson===1?'en kort innføring':`${mix.lesson} korte innføringer`}`:''}. {continuesNote(todaysDaily.chapter?.title) || (reviewedToday && !mix.repeats?'Ingen av kortene har du svart på tidligere i dag.':'')}</p>
            {/if}
            <button class={dailyDone && !begun?'secondary':'primary'} disabled={busy} onclick={()=>run(()=>continueSession(todaysDaily))}>{begun?'Fortsett der du var':dailyDone?'Start det ekstra kapitlet':'Start dagens kapittel'}</button>
          {:else if plan.length}
            <p class="eyebrow">{dailyDone?'Ekstra kapittel · frivillig':chapter?`${chapter.era}${chapter.span?` · ${chapter.span}`:''}`:'Repetisjon'}</p>
            <h2>{chapter?.title || 'Det du holder på å glemme'}</h2>
            {#if coreProgress}<StorySpine curriculum={data.curriculum} progress={coreProgress} highlight={selection.units || []} compact />{/if}
            <div class="t-counts"><span><strong>{plan.filter(q=>q.reason==='Due review').length}</strong>repetisjoner</span><span><strong>{fresh.length}</strong>nye kort</span><span><strong>{plan.filter(q=>q.reason===PERSPECTIVE_REASON).length}</strong>{plan.filter(q=>q.reason===PERSPECTIVE_REASON).length===1?'perspektiv':'perspektiver'}</span></div>
            {#if dailyDone && continuesNote(chapter?.title)}<p class="t-sub">{continuesNote(chapter?.title)}</p>{/if}
            {#if (selection.units || []).length>1}<p class="t-sub">Også i dag: {selection.units.filter(id=>id!==data.curriculum.units.find(u=>u.title===chapter?.title)?.id).map(unitTitle).join(' og ')}</p>{/if}
            <button class={dailyDone?'secondary':'primary'} disabled={busy} onclick={()=>run(()=>beginSession())}>{dailyDone?'Start et ekstra kapittel':'Start dagens kapittel'}</button>
          {:else}
            <h2>Ferdig for i dag</h2><p class="t-sub">Alt som skulle repeteres er gjort. Nye kort i de aktive emnene kommer når du har repetert de forrige.</p>
            {#if coreProgress}{@const next=focusPath[0]}{#if next}<button class="secondary" onclick={()=>run(()=>beginSession(null,{unitId:next.id,unitMode:'learn',title:next.title}))}>Les neste kapittel nå: {next.title}</button>{/if}{/if}
          {/if}
          {#if staleDaily && !todaysDaily}<p class="t-sub stale-session">Økten fra {new Date(session.startedAt).toLocaleDateString('nb-NO',{weekday:'long'})} ble ikke fullført ({doneLabel(session)}). Svarene er lagret, og det som gjensto, kommer med i planen for i dag.</p>{/if}
          <div class="t-focus"><p><span class="s-label">Fokus</span><span class="t-focus-text">{focusSummary}</span></p><button class="secondary sm" aria-expanded={focusOpen} aria-controls="focus-panel" onclick={()=>focusOpen=!focusOpen}>{focusOpen?'Ferdig':'Endre'}</button></div>
          {#if focusOpen}
            <section id="focus-panel" class="t-focus-panel" aria-label="Velg fokus for dagens kapittel">
              <h3 class="s-label">Neste kapittel</h3>
              <p class="t-sub">Velg hva du vil jobbe med. Valget gjelder til emnet har vært gjennom alle kortene sine.</p>
              <div class="t-rows">{#each focusPath.slice(0,6) as unit}{@const row=coreProgress.units.get(unit.id)}{@const picked=chosenUnit?unit.id===chosenUnit.id:chapter?.title===unit.title}
                <button class="t-row t-pick" data-status={row.status} aria-pressed={picked} onclick={()=>chooseChapter(unit.id)}><span class="s-dot" aria-hidden="true"></span><span class="t-row-text"><strong>{unit.title}</strong><small>{unit.years?`${yearSpan(unit)} · `:''}{domainTitle(unit.domainId)} · {UNIT_STATUS[row.status].label}</small></span>{#if picked}<span class="t-picked">{chosenUnit?'Valgt':'Neste'}</span>{/if}</button>
              {/each}</div>
              <button class="quiet t-all" onclick={()=>{query='';atlasTab='emner';navigate('atlas');}}>Velg blant alle emner<svg class="s-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg></button>
              <h3 class="s-label">Fagområder</h3>
              <div class="chips t-domains"><button type="button" class="chip" aria-pressed={!focusDomains.length} onclick={allDomains}>Alle</button>{#each data.curriculum.domains as domain}<button type="button" class="chip" aria-pressed={prefs.collectionIds.includes(domain.id)} onclick={()=>toggleCollection(domain.id)}>{domain.title}</button>{/each}</div>
              <label class="t-toggle"><input type="checkbox" checked={prefs.story!==false} onchange={e=>prefs.story=e.currentTarget.checked}><span>Følg historien gjennom tid<small>Nye emner i tidsrekkefølge på tvers av fag. Slått av: grunnleggende emner først, fag for fag.</small></span></label>
              <p class="t-sub t-saved">Lagres med en gang.{todaysDaily?' Dagens påbegynte økt fortsetter som før; endringen gjelder neste økt.':''} <button class="link-button" onclick={()=>{meTab='okten';navigate('me');}}>Øktlengde og nytt stoff</button></p>
            </section>
          {/if}
        </div>
        <GateLine status={gate} onopen={()=>{gameOpen='dagens-gate';navigate('spill');}} />
        {#if otherOpen.length && !resumeFirst}{@render resumeCard(otherOpen[0])}{/if}
        {#if !reviews.length && !prefs.introSeen}<div class="t-intro"><details><summary>Slik fungerer Atlas</summary><ul><li>Hver dag er et kapittel i én historie gjennom tid: en epoke, og hva som skjedde andre steder samtidig.</li><li>Hvert emne begynner med en kort innføring. Spørsmålene kommer litt etter, så du henter fram i stedet for å kopiere.</li><li>Det du holder på å glemme, kommer tilbake til riktig tid. Noen minutter om dagen er nok.</li></ul></details><button class="quiet" onclick={()=>run(async()=>{prefs.introSeen=true;await savePreferences(true);})}>Skjønner</button></div>{/if}
        {#if coreProgress}
          {@const path=focusPath.filter(u=>!(selection.units || []).includes(u.id)).slice(0,3)}
          {#if path.length}<section class="t-next"><h2 class="s-label">Neste på reisen</h2>
          <div class="t-rows">{#each path as unit}{@const row=coreProgress.units.get(unit.id)}
            <button class="t-row" data-status={row.status} onclick={()=>openUnit(unit.id)}><span class="s-dot" aria-hidden="true"></span><span class="t-row-text"><strong>{unit.title}</strong><small>{unit.years?`${yearSpan(unit)} · `:''}{domainTitle(unit.domainId)} · {row.status==='new'?'Ikke startet':UNIT_STATUS[row.status].label}</small></span><svg class="s-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg></button>
          {/each}</div><button class="quiet t-all" onclick={()=>{atlasTab='tid';navigate('atlas');}}>Se hele reisen<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg></button></section>{/if}
        {/if}
      {:else}
      <div class="t-chapter"><h2>Dagens quiz</h2>{#if todaysDaily}<p class="t-sub">{doneLabel(todaysDaily)}</p><button class="primary" disabled={busy} onclick={()=>run(()=>continueSession(todaysDaily))}>Fortsett der du var</button>{:else}<p class="t-sub">{selection.queue.length} spørsmål · nivå {preferredLevel(prefs) || 'alle'}</p><button class="primary" disabled={busy || !selection.queue.length} onclick={()=>run(()=>beginSession())}>Start dagens quiz</button>{/if}</div>
        {#if otherOpen.length && !resumeFirst}{@render resumeCard(otherOpen[0])}{/if}
      {/if}
      <div class="t-practice"><div><h2>Øv fritt</h2><p>Velg tema, nivå og form: kart, piler, tidslinjer, flervalg eller skriving.</p></div><button class="secondary" onclick={()=>{quizSetup=true;window.scrollTo(0,0);}}>Lag en quiz</button></div>
      {#if data.curriculum}{#await import('../lib/lytt/Entry.svelte') then {default: Entry}}<Entry {db} away={Boolean(listen)} onopen={next=>listen=next} />{:catch}{''}{/await}{/if}
      {/if}
      {#if quizSetup}<div class="t-back"><button class="s-back" onclick={()=>quizSetup=false}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>I dag</span></button></div><header class="t-head"><h1>Lag en quiz</h1></header>
        <div class="t-builder">
          <label class="t-field">Tema<select class="select" bind:value={quizCollection}><option value="">Alt innhold</option>{#if data.collections.some(c=>c.core)}<optgroup label="Fagområder">{#each data.collections.filter(c=>c.core).sort((a,b)=>a.order-b.order) as c}<option value={c.id}>{c.title}</option>{/each}</optgroup>{/if}<optgroup label="Registre og verden">{#each data.collections.filter(c=>!c.core) as c}<option value={c.id}>{c.title}</option>{/each}</optgroup></select></label>
          <fieldset><legend>Nivå</legend><div class="level-picker">{#each LEVELS as l}<button type="button" class="level-option" aria-pressed={quizLevel===l.id} disabled={!availability.levels.has(l.id)} onclick={()=>quizLevel=l.id}><strong>{l.id}</strong><small>{l.name}</small></button>{/each}</div><p class="level-note">{LEVELS.find(l=>l.id===quizLevel)?.note}</p></fieldset>
          <fieldset class="format-picker"><legend>Form</legend><div class="format-grid">{#each [...FORMAT_CHOICES,...WORLD_FORMAT_CHOICES] as format}{@const levels=availability.formats.get(format.id) || []}{#if levels.length}<button class="format-choice" aria-pressed={quizMode===format.id} onclick={()=>{quizMode=format.id;if(!levels.includes(quizLevel))quizLevel=levels.reduce((best,l)=>Math.abs(l-quizLevel)<Math.abs(best-quizLevel)?l:best,levels[0]);}}><strong>{format.label}</strong><small>{levels.includes(quizLevel)?format.note:`Nivå ${levels.join(', ')}`}</small></button>{/if}{/each}</div></fieldset>
          <button class="primary" disabled={busy || !formatAvailable(quizMode)} onclick={()=>run(()=>beginSession(quizMode,{collectionId:quizCollection,level:quizLevel,title:quizCollection?titleFor(quizCollection):'Fri quiz'}))}>Start quiz</button>
          {#if !formatAvailable(quizMode)}<p class="t-sub">Ingen spørsmål i denne formen på dette nivået. Velg et annet nivå eller tema.</p>{/if}
        </div>
      {/if}
      {#if otherOpen.length>1 && !quizSetup}<section class="t-open"><h2 class="s-label">Også påbegynt</h2><div class="t-rows">{#each otherOpen.slice(1) as item (item.sessionId)}<div class="t-open-row"><button class="t-row" disabled={busy} onclick={()=>run(()=>continueSession(item))}><span class="t-row-text"><strong>{item.title || 'Quiz'}</strong><small>{doneLabel(item)} · {displayDate(lastActivity(item))}</small></span><svg class="s-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg></button><button class="quiet t-remove" disabled={busy} aria-label={`Avslutt ${item.title || 'quizen'}`} onclick={()=>run(()=>closeSession(item))}>Avslutt</button></div>{/each}</div></section>{/if}
      {#if memoryLine && !quizSetup}<div class="t-practice"><p>{memoryLine.text}</p><button class="secondary" onclick={openMemory}>{memoryLine.action}</button></div>{/if}
      </div>
    {/if}
  {:else if view === 'atlas'}
    <div class="atlas-page">
    {#snippet leksikon(mode)}
      {#if lexKit}<lex.Leksikon {mode} kit={lexKit} shelf={lex.shelf} page={entry} back={backLabel(trail,id=>lex.pageTitle(lexKit.library,id))} {query} now={clock} progress={coreProgress} {states} {reviews} {targets} {maps} owned={chestsOn && chestRecord?new Set(Object.keys(chestRecord.owned)):null}
        question={lookup} closed={openNow.map(question=>question.card)} {busy} focusUnitId={chosenUnit?.id || ''} canMap={id=>unitMapTargets(id).length>2} hasGraph={Boolean(worldGraph)} fetchNote={sourceProgress || sourceStatus} bind:view={lexicon}
        onback={leaveEntry} onopen={openEntry} oncard={card=>{album={set:'',card};query='';searching=false;atlasTab='samlingen';window.scrollTo(0,0);}} onquery={text=>{query=text;}} onreturn={returnToQuestion} onpass={()=>{if(lookup)passed=[...passed,lookup.key].slice(-10);}}
        onstart={id=>run(()=>beginSession(null,{unitId:id,unitMode:'learn',title:unitTitle(id)}))} onreview={id=>run(()=>beginSession(null,{unitId:id,unitMode:'review',title:unitTitle(id)}))}
        onmap={id=>run(()=>beginSession('geography',{targetIds:unitMapTargets(id),level:0,title:`Kart: ${unitTitle(id)}`}))} onfocus={chooseChapter} onpractise={(id,title)=>run(()=>beginSession('mixed',{entityId:id,title,level:0}))} onfetch={id=>run(()=>loadMoreSources(id))} onlisten={id=>listen={mode:'read',ids:[id]}}
        onlens={id=>{try{const saved=JSON.parse(localStorage.getItem('atlas-world')||'{}');localStorage.setItem('atlas-world',JSON.stringify({...saved,focusId:id}));}catch{/* The map opens without a chosen place. */}query='';navigate('world');}} />
      {:else if lexFailed}<p>Leksikonet kunne ikke hentes. Åpne Atlas med nett én gang, og prøv igjen.</p>{#if entry}<button class="secondary" onclick={leaveEntry}>Tilbake</button>{/if}
      {:else}<p class="muted" aria-busy="true">Åpner leksikonet …</p>{/if}
    {/snippet}
    {#if entry}{@render leksikon('page')}
    {:else}
      <h1 class="sr-only">Atlas</h1>
      <div class="lx-field"><div class="atlas-searchbar"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="m13.2 13.2 4 4"/></svg><input class="input atlas-search" id="search" bind:value={query} type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Søk i alt" aria-label="Søk i Atlas" onfocus={()=>searching=true} onkeydown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}></div>{#if searching || query.trim()}<button class="quiet" onclick={()=>{query='';searching=false;window.scrollTo(0,0);}}>Avbryt</button>{/if}</div>
      {#if searching || query.trim()}{@render leksikon('search')}
      {:else}
        <div class="ruled-tabs" role="tablist" aria-label="Velg visning">{#each [['tid','Tid'],['kart','Kart'],['emner','Emner'],...(chestsOn?[['samlingen','Samlingen']]:[])] as [id,label]}<button role="tab" aria-selected={atlasTab===id} onclick={()=>{atlasTab=id;album={set:'',card:''};}}>{label}</button>{/each}</div>
        {#if atlasTab==='tid' && data.curriculum && coreProgress}
          <div class="atlas-tid"><StorySpine curriculum={data.curriculum} progress={coreProgress} highlight={selection.units || []} onOpen={openUnit} bind:zoom={timelineState.zoom} bind:domain={timelineState.domain} bind:selectedId={timelineState.selectedId} /></div>
        {:else if atlasTab==='kart'}
          {#if worldGraph && maps.some(m=>m.id==='world')}<WorldExplorer graph={worldGraph} dataset={maps.find(m=>m.id==='world')} bind:relevance={prefs.relevance} {typeLabel} {relationLabel} formatAvailable={id=>targets.some(t=>t.format===id)} onSave={()=>run(()=>put(db,'settings',JSON.parse(JSON.stringify(prefs))))} onOpen={openEntry} onQuiz={(objective,scope)=>run(()=>beginSession(objective,scope))} onUnit={openUnit} />
    {:else}<div class="card"><p>Verdensutforskeren trenger kunnskapspakke 2.1.0. Koble til nettet for å oppdatere.</p><button class="secondary" disabled={busy} onclick={()=>run(()=>checkUpdates(true))}>Se etter oppdatering</button></div>{/if}
        {:else if atlasTab==='samlingen' && chestsOn}
          {#if chestKit && chestCatalogue?.cards.length}<chestKit.Album record={chestRecord} catalogue={chestCatalogue} {maps} sources={data.sources} bind:place={album} testFor={cardTest} {busy} onopen={id=>openChestId=id} onsee={ids=>void changeChests(chestKit.seeCards(db,ids)).catch(()=>{})}
            onexchange={id=>run(()=>changeChests(chestKit.exchangeCard(db,id,chestCatalogue)))} ontopic={openUnit} onentity={openEntry} ontest={card=>run(()=>testCard(card))} />
          {:else}<p class="muted" role="status">Henter kortene …</p>{/if}
        {:else}
          {#if data.curriculum && coreProgress}
            {@render leksikon('topics')}
    {:else}<section class="hero"><h1>Emner</h1><p class="lead">Oppdater innholdet for å få emnene.</p></section>{/if}
        {/if}
      {/if}
    {/if}
    </div>
  {:else if view === 'spill'}
    {#snippet gameChest(key)}{#if chestsOn && chestKit}<chestKit.Notice record={chestRecord} chestId={`chest:${key}`} onopen={id=>openChestId=id} />{/if}{/snippet}
    {#await import('../lib/games/Spill.svelte')}<p class="muted" aria-busy="true">Åpner spillene …</p>{:then {default: Spill}}
      <Spill {db} {data} {maps} {reviews} {knownNames} index={recognitionIndex} look={prefs.look} sound={prefs.gameSound!==false} bind:open={gameOpen} {chestsOn} reward={gameChest} onsound={on=>prefs.gameSound=on} onstate={next=>{gameInfo=next;if(next)lastGame=next;}}
        onwin={()=>{gameWins++;keepSafe(true);}} onpractise={(ids,title)=>run(()=>beginSession('mixed',{targetIds:ids,level:0,title:`Fra ${title}`}))} onunit={openUnit} onread={openEntry} onfail={failure=>{if(isConnectionError(failure))void reconnect();else void logEvent(db,'games',failure?.message || String(failure),'error').catch(()=>{});}} />
    {:catch}<h1>Spill</h1><p>Spillene kunne ikke hentes. Åpne Atlas med nett én gang, og prøv igjen.</p>{/await}
  {:else if view === 'me' && training}
    {#if mem}<mem.Training memory={mem.store} workshop={mem.store.workshop({data,targets,maps,knownNames})} {data} {maps} due={target=>stateForTarget(target,targets,states,reviews)?.due || null} onstate={info=>trainingInfo=info} onclose={leaveTraining} ondone={leaveTraining} />
    {:else if memFailed}<h1>Øvingen kunne ikke åpnes</h1><p>Åpne Atlas med nett én gang, og prøv igjen.</p><button class="secondary" onclick={leaveTraining}>Tilbake</button>
    {:else}<p class="muted" aria-busy="true">Åpner øvingen …</p>{/if}
  {:else if view === 'me'}
    <div class="me-page">
    <h1 class="me-title">Deg</h1>
    <div class="ruled-tabs" role="tablist" aria-label="Velg visning">{#each [['fremgang','Fremgang'],['okten','Økten'],['innstillinger','Innstillinger']] as [id,label]}<button role="tab" aria-selected={meTab===id} onclick={()=>meTab=id}>{label}</button>{/each}</div>
    {#if meTab==='fremgang'}
<div class="sub-nav" role="group" aria-label="Velg fremgangsvisning">{#each [{id:'overview',label:'Oversikt'},{id:'memory',label:'Hukommelse'},{id:'levels',label:'Nivåer og akser'},{id:'topics',label:'Quiztemaer'},{id:'history',label:'Siste svar'}] as tab}<button aria-pressed={progressTab===tab.id} onclick={event=>{progressTab=tab.id;event.currentTarget.scrollIntoView?.({inline:'center',block:'nearest'});window.scrollTo(0,0);}}>{tab.label}</button>{/each}</div>
    {#if progressTab==='overview'}
    <section class="ledger-stats"><div class="stat-row"><div class="stat"><strong>{summary.answered}</strong><span>Ulike spørsmål besvart</span></div><div class="stat"><strong>{summary.correct}</strong><span>Riktige uten hjelp sist</span></div></div><p class="muted">Dagens økt, emner og fri quiz teller med.</p></section>
    {/if}
    {#if progressTab==='overview' && data.curriculum && coreProgress}<section class="ledger"><h2>Kunnskapskart</h2><p class="muted">Andel kort du sist svarte riktig på uten hjelp, per fagområde.</p>{#each data.curriculum.domains as domain}{@const row=coreProgress.domains.get(domain.id)}{@const pct=row.total?Math.round(100*row.correct/row.total):0}<button class="unit-row ledger-row" onclick={()=>openEntry(`fag:${domain.id}`)}><span class="unit-text"><strong>{domain.title}</strong><small class="muted">{row.complete} av {row.units} emner gjennomført · {row.correct} av {row.total} kort</small><span class="bar small"><span style={`width:${pct}%`}></span></span></span><span class="ledger-num" aria-hidden="true">{pct}<small>%</small></span></button>{/each}</section>{/if}
    {#if progressTab==='overview'}
    <div class="card"><h2>Øv videre</h2><p class="muted">{progress.retryIds.length} spørsmål hadde sist feil svar eller læringsstøtte.</p><button class="primary" disabled={!progress.retryIds.length || busy} onclick={()=>run(()=>beginSession('mixed',{targetIds:progress.retryIds,level:0,title:'Øv videre'}))}>Øv på det du trenger</button></div>
    <div class="card"><h2>Siste sju dager</h2><div class="week-activity">{#each progress.days as day}<div><strong>{day.count}</strong><span class="activity-bar" style={`height:${8+Math.min(60,day.count*3)}px`}></span><small>{day.label}</small></div>{/each}</div><p class="muted">Antall besvarte oppgaver, inkludert ekstraøving.</p></div>
    {/if}
    
    {#if progressTab==='overview'}<div class="card"><h2>Hva slags øving?</h2><p class="muted">Siste svar uten hjelp, fordelt på ferdighet. Egenvurderte forklaringer er ikke en måling av full mestring.</p><div class="result-grid"><span><strong>{abilities.recognized}</strong>gjenkjent</span><span><strong>{abilities.recalled}</strong>hentet fram</span><span><strong>{abilities.explained}</strong>forklart med egenvurdering</span></div>{#if selfApprovedCount}<p class="muted">{selfApprovedCount} tekstsvar er godkjent av deg selv. De teller som riktige, men aldri som «Satt lett».</p>{/if}</div>{/if}
    {#if progressTab==='memory'}
      {#if mem}<mem.Memory memory={mem.store} {targets} {states} {reviews} {data} {maps} {knownNames} {busy} onrescue={ids=>run(()=>beginSession(null,{rescue:true,targetIds:ids,level:0,title:'Redningsrunde'}))} ontrain={()=>{trainingFrom=window.scrollY;training=true;}} onend={()=>trainingInfo=null} />
      {:else if memFailed}<p>Siden kunne ikke hentes. Åpne Atlas med nett én gang, og prøv igjen.</p>{:else}<p class="muted" aria-busy="true">Åpner hukommelsen …</p>{/if}
    {/if}
    {#if progressTab==='levels'}
      {@const insight=axisInsights(targets,reviews)}
      <div class="card"><h2>Hva gjør det vanskelig for deg?</h2>
        <p class="muted">Et spørsmål kan være vanskelig av fire ulike grunner. Andelen viser siste svar uten hjelp, for hvert trinn på aksen.</p>
        {#if insight.weakest}<p class="insight">Du faller mest på <strong>{insight.weakest.axis.label.toLocaleLowerCase('nb')}</strong>: {insight.weakest.axis.note}</p>{:else}<p class="muted">Svar på flere spørsmål for å se et mønster.</p>{/if}
        {#each insight.rows as row}<div class="axis-insight"><h3>{row.axis.label}</h3><div class="axis-steps">{#each row.steps as cell}<span><small>{row.axis.steps[cell.step-1]}</small><strong>{cell.rate===null?'–':`${Math.round(cell.rate*100)} %`}</strong><i style:width={`${cell.rate===null?0:Math.round(cell.rate*100)}%`}></i><em>{cell.answered} svar</em></span>{/each}</div></div>{/each}
      </div>
      <h2 class="section-title">Nivåene</h2>
      {#each LEVELS as level}{@const result=quizProgress(targets.filter(t=>t.level===level.id),reviews)}<div class="card level-entry"><h3><span class="level-id">{level.id}</span>{level.name}</h3><p class="muted">{level.note}</p>
        <div class="coverage-track" role="img" aria-label={`${result.correct} ${riktig(result.correct)} uten hjelp, ${result.answered-result.correct} trenger øving, ${result.remaining} usett`}><span class="coverage-correct" style={`width:${result.total?100*result.correct/result.total:0}%`}></span><span class="coverage-practice" style={`width:${result.total?100*(result.answered-result.correct)/result.total:0}%`}></span></div>
        <p class="muted">{result.correct} {riktig(result.correct)} uten hjelp · {result.answered-result.correct} trenger øving · {result.remaining} usett</p>
        <button class="secondary" disabled={busy} onclick={()=>run(()=>beginSession('mixed',{level:level.id,title:`Nivå ${level.id}: ${level.name}`}))}>Øv på nivå {level.id}</button></div>{/each}
    {/if}
    {#if progressTab==='topics'}<h2 class="section-title">Quiztemaer du har øvd på</h2>{#each data.collections as collection}{@const result=quizProgress(targets.filter(t=>t.collectionIds.includes(collection.id)),reviews)}{#if result.answered}<button class="entity-row" onclick={()=>{quizCollection=collection.id;quizSetup=true;navigate('today');quizSetup=true;}}><span><strong>{collection.title}</strong><small>{result.answered} besvart · {result.correct} {riktig(result.correct)} sist</small></span></button>{/if}{/each}
    {/if}
    {#if !summary.answered && progressTab==='overview'}<p class="muted">Start en quiz for å se fremgangen din.</p><button class="primary" onclick={()=>navigate('today')}>Velg quiz</button>{/if}
    {#if progressTab==='history'}<details class="card" open><summary>Siste svar</summary>{#each [...reviews].sort((a,b)=>b.timestamp.localeCompare(a.timestamp)).slice(0,10) as review}<p class="detail"><strong>{targets.find(t=>t.id===review.targetId)?.prompt || 'Tidligere spørsmål'}</strong><br><span class="muted">{review.learnedFirst?'Lært først':review.usedHint?'Med hint':review.correct===true?'Riktig':review.correct===false?'Feil':'Svar vist'} · {displayDate(review.timestamp)}</span></p>{/each}</details>{/if}
    {:else if meTab==='okten'}
    
    <p class="muted">Dette styrer dagens kapittel. Endringene lagres med en gang. Fri quiz velger du når du starter den.</p>
    <form onsubmit={event=>{event.preventDefault();run(async()=>{await savePreferences();});}}>
      {#if data.curriculum}<div class="card"><h2>Fagområder</h2><p class="muted">Ingen valgt betyr alle. Nye emner veksler mellom fagområdene du velger.</p><div class="chips">{#each data.curriculum.domains as domain}<button type="button" class="chip" class:active={prefs.collectionIds.includes(domain.id)} aria-pressed={prefs.collectionIds.includes(domain.id)} onclick={()=>toggleCollection(domain.id)}>{domain.title}</button>{/each}</div></div>{/if}
      <div class="card stack"><label class="field">Øktlengde<select class="select" bind:value={prefs.dailyMinutes}><option value={3}>Kort · omtrent 6 spørsmål</option><option value={5}>Vanlig · omtrent 10 spørsmål</option><option value={10}>Lang · omtrent 20 spørsmål</option></select></label><label class="field">Nytt stoff<select class="select" bind:value={prefs.newRatio}><option value={0}>Bare repetisjon når noe er klart</option><option value={0.25}>Lite nytt</option><option value={0.4}>Balansert</option><option value={0.6}>Mye nytt</option></select></label><p class="muted detail">Repetisjoner kommer alltid først. Nye kort fyller resten av økten.</p>
        <label class="row toggle"><input type="checkbox" checked={prefs.story!==false} onchange={e=>prefs.story=e.currentTarget.checked}><span>Følg historien gjennom tid<small class="muted">Nye emner åpnes i tidsrekkefølge på tvers av fag, med et tidløst emne innimellom.</small></span></label>
        <fieldset><legend>Nivå for perspektiver og registre</legend><div class="level-picker">{#each LEVELS as l}<button type="button" class="level-option" aria-pressed={preferredLevel(prefs)===l.id} onclick={()=>prefs.level=l.id}><strong>{l.id}</strong><small>{l.name}</small></button>{/each}</div><p class="level-note">{LEVELS.find(l=>l.id===preferredLevel(prefs))?.note || 'Alle nivåer.'}</p></fieldset></div>
      <details class="card"><summary>Registre og fri quiz</summary><p class="muted">Disse valgene gjelder bare quizer fra registrene (Nobelpriser, kommuner, land), ikke emnene.</p><h3>Samlinger</h3><div class="chips">{#each data.collections.filter(c=>!c.core) as collection}<button type="button" class="chip" class:active={prefs.collectionIds.includes(collection.id)} aria-pressed={prefs.collectionIds.includes(collection.id)} onclick={()=>toggleCollection(collection.id)}>{collection.title}</button>{/each}</div>
      <h3>Hva er relevant for deg?</h3><p class="muted">Spørsmål fra registrene vektes etter påvirkning, aktualitet og nærhet. Nå: Påvirkning {prefs.relevance?.impact ?? DEFAULT_RELEVANCE.impact} · Aktualitet {prefs.relevance?.actuality ?? DEFAULT_RELEVANCE.actuality} · Nærhet {prefs.relevance?.locality ?? DEFAULT_RELEVANCE.locality}.</p><button type="button" class="secondary" onclick={openWeights}>Endre vektingen i Kart</button><div class="stack"><label class="field">Fagområde<select class="select" bind:value={prefs.subject}><option value="all">Alle fagområder</option>{#each [...new Set(data.collections.map(c=>c.subject))] as subject}<option value={subject}>{subjectLabel(subject)}</option>{/each}</select></label><label class="field">Geografisk relevans<select class="select" bind:value={prefs.geography}><option value="global">Global betydning</option><option value="norway">Mer norsk relevans</option></select></label><p class="muted detail">Norske spørsmål prioriteres.</p><label class="field">Bredde<select class="select" bind:value={prefs.breadth}><option value="broad">Veksle mellom fagområder</option><option value="deep">Fordypning</option></select></label><div class="row"><label class="field">Fra år<input class="input" type="number" min="-10000" max="2100" placeholder="Valgfritt" bind:value={prefs.fromYear}></label><label class="field">Til år<input class="input" type="number" min="-10000" max="2100" placeholder="Valgfritt" bind:value={prefs.toYear}></label></div><p class="muted detail">Årsfilteret gjelder spørsmål med dato.</p></div></details>
      {#if prefsNote}<p class="settings-note" role="alert">{prefsNote}</p>{/if}
    </form>
    {:else}

    <div class="settings-list">
      <section class="set-group"><h2 class="group-title">Visning</h2><div class="set-rows">
      <div class="settings-row"><div><label for="look">Stil</label><p>{LOOKS.find(l=>l.id===prefs.look)?.note}</p></div><select id="look" class="select" bind:value={prefs.look}>{#each LOOKS as l}<option value={l.id}>{l.label}</option>{/each}</select></div>
      <div class="settings-row"><label for="theme">Lyst eller mørkt</label><select id="theme" class="select" bind:value={prefs.theme}><option value="system">Følg enheten</option><option value="light">Lyst</option><option value="dark">Mørkt</option></select></div>
      </div></section>
      <section class="set-group"><h2 class="group-title">Kister og spill</h2><div class="set-rows">
      <div class="settings-row"><div><label for="chests">Kister når du lærer</label><p>Slått av ser du verken kister eller Samlingen. Kortene beholdes, og slår du på igjen, får du kistene du har fortjent i mellomtiden.</p></div><select id="chests" class="select" value={chestsOn?'on':'off'} onchange={e=>prefs.chests=e.currentTarget.value==='on'}><option value="on">På</option><option value="off">Av</option></select></div>
      <div class="settings-row"><div><label for="game-sound">Lyd i spill</label><p>Følger lydbryteren på telefonen.</p></div><select id="game-sound" class="select" value={prefs.gameSound!==false?'on':'off'} onchange={e=>prefs.gameSound=e.currentTarget.value==='on'}><option value="on">På</option><option value="off">Av</option></select></div>
      {#if chestsOn}<div class="settings-row"><div><label for="chest-sound">Lyd når du åpner kister</label><p>Følger lydbryteren på telefonen.</p></div><select id="chest-sound" class="select" value={prefs.chestSound!==false?'on':'off'} onchange={e=>prefs.chestSound=e.currentTarget.value==='on'}><option value="on">På</option><option value="off">Av</option></select></div>{/if}
      </div></section>
      <section class="set-group"><h2 class="group-title">Påminnelse</h2><div class="set-rows">
      <div class="settings-row"><div><label for="reminder">Daglig påminnelse</label><p>Legges i kalenderen din</p></div><input id="reminder" class="input" type="time" bind:value={prefs.reminderTime} onchange={()=>run(()=>savePreferences(true))}></div>
      <div class="settings-row"><span>Legg påminnelsen i kalenderen</span><button class="secondary" onclick={()=>run(async()=>{await savePreferences(true);download(reminderCalendar(prefs.reminderTime),'atlas-daily-practice.ics','text/calendar');})}>Legg til</button></div>
      </div></section>
      <section class="set-group"><h2 class="group-title">Appen</h2><div class="set-rows">
      <div class="settings-row"><div><span>Oppdateringer</span><p>App {APP_VERSION} · innhold {data.version}</p></div><button class="secondary" disabled={busy || appCheck.state==='checking'} onclick={()=>run(async()=>{await checkAppUpdate(true);await checkUpdates(true);})}>{appCheck.state==='checking'?'Sjekker …':'Se etter'}</button></div>
      {#if updateReady}<div class="settings-row"><span>Ny apputgave er klar</span><button class="primary" disabled={busy} onclick={()=>run(applyUpdate)}>Installer</button></div>{:else if appCheck.state==='pending'}<div class="settings-row"><span role="status">Ny utgave er publisert, men ennå ikke aktiv.</span><button class="secondary" onclick={()=>run(async()=>{if(session)await put(db,'sessions',{...session,draft:draftNow()});window.location.reload();})}>Last inn på nytt</button></div>{:else if appCheck.state==='failed'}<p class="settings-note" role="status">{appCheck.message}</p>{/if}
      {#if !installed}<div class="settings-row"><div><span>Installer Atlas</span><p>iPhone: Del → Legg til på Hjem-skjerm i Safari.</p></div>{#if installPrompt}<button class="secondary" onclick={()=>run(async()=>{await installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;})}>Installer</button>{/if}</div>{/if}
      </div></section>
      {#if safety}{#await import('../lib/safety/Trygghet.svelte') then {default: Trygghet}}<Trygghet {safety} {db} answers={reviews.length} missing={missingAnswers} onbrought={copyBrought} />{:catch}<p class="settings-note">Trygghet kunne ikke åpnes. Start Atlas på nytt.</p>{/await}{/if}
    </div>
    <details class="card diagnostics" ontoggle={event=>{if(event.currentTarget.open)run(async()=>{await checkStorage();await refresh();});}}><summary>Diagnostikk</summary>
      <h3>Lagring og frakoblet tilgang</h3><p>Nettleserbruk: {storageInfo.usage===undefined?'Utilgjengelig':`${Math.round(storageInfo.usage/1024)} KB`} av {storageInfo.quota===undefined?'ukjent kvote':`${Math.round(storageInfo.quota/1024/1024)} MB`}</p><p>Lagrede appdata: {Math.round((storageInfo.cacheBytes || 0)/1024)} KB · {storageInfo.cachedFiles || 0} filer</p><p>Varig lagring: {storageInfo.persistent?'Innvilget':'Ikke innvilget eller støttet'} · Frakoblet app: {offlineReady?'Installert':'Klargjøres eller er utilgjengelig'}</p>
      <div class="chips"><button class="secondary" onclick={()=>run(()=>offlineMode(true))}>Test uten nettverk</button></div>
      <h3>Kunnskap</h3><p>{data.id} · {data.version} · skjema {data.schemaVersion}</p><p>{data.entities.length} kunnskapselementer · {data.relationships.length} forbindelser · {data.targets.length} øvelsesmål · {data.sources.length} kilder</p><p>Kunnskapsberedskap: {readiness(data).score}% <span class="muted">(40 % kildedekning + 30 % forklaringsdekning + 30 % forbindelsesdekning)</span></p><p class="muted">Siste innholdssjekk: {lastUpdate?new Date(lastUpdate.checkedAt).toLocaleString('nb-NO'):'Ikke kontrollert'} · {lastUpdate?.status === 'success' ? 'Vellykket' : lastUpdate?.status === 'failed' ? 'Mislyktes' : 'Ukjent'}{lastUpdate?.message?` · ${lastUpdate.message}`:''}</p>
      <div class="chips"><button class="secondary" onclick={()=>run(validateKnowledge)}>Valider</button><button class="secondary" onclick={()=>run(async()=>{await installPackage(db,data,{hash:data.hash});notify('Kunnskapsindeksene er gjenbygd; læringshistorikken er beholdt.');})}>Bygg indeksene på nytt</button></div>
      <h3>Innholdsdekning</h3><p class="muted">Hva biblioteket inneholder og mangler. Dette måler ikke kunnskapen din.</p>{#each contentCoverage as coverage}<details class="coverage"><summary>{coverage.title}</summary><p class="muted">{coverage.scope}</p><p>{coverage.facts} testede fakta · {coverage.introductions} introduksjoner · {coverage.connections} sammenhengsøvelser · {coverage.paths} læringsstier</p><p class="muted">{coverage.untestedEntities} registeroppføringer uten øvelser. {coverage.sourced} testede fakta har kilder.</p>{#if coverage.gaps.length}<h3>Videre utvikling</h3><ul>{#each coverage.gaps as gap}<li>{gap}</li>{/each}</ul>{/if}</details>{/each}
      <h3>Repetisjonsplan</h3><p class="muted">FSRS · ts-fsrs 5.4.2 · mål for bevaring 90 %</p>{#each [...reviews].reverse().slice(0,8) as review}{@const state=states.find(s=>s.id===(review.schedulerId || review.targetId))}<p class="detail-line"><strong>{review.targetId}</strong><br>{reasonLabel(review.reason)} · {ratingLabels[review.rating-1]} · stabilitet {state?.stability?.toFixed(1) || '0'} d · vanskelighet {state?.difficulty?.toFixed(1) || '0'}<br><span class="muted">{review.nextDue?`Neste: ${new Date(review.nextDue).toLocaleString('nb-NO')}`:'Ekstraøving'}</span></p>{/each}
      <h3>Logg</h3>{#each [...logs].sort((a,b)=>b.timestamp.localeCompare(a.timestamp)).slice(0,10) as log}<p class="detail-line"><strong>{log.component} · {log.severity === 'error' ? 'Feil' : log.severity === 'warning' ? 'Advarsel' : 'Informasjon'}</strong><br>{log.message}<br><span class="muted">{new Date(log.timestamp).toLocaleString('nb-NO')}</span></p>{:else}<p class="muted">Ingen feil er registrert.</p>{/each}
      <div class="chips"><button class="secondary" onclick={()=>download({exportedAt:new Date().toISOString(),logs},'atlas-diagnostics.json')}>Eksporter</button><button class="quiet danger" onclick={()=>pendingDestruction='logs'}>Tøm loggen…</button></div>
    </details>
    {/if}
    </div>
  {/if}
  {#if data && !loading && quizoffOpen}<div hidden={view!=='quizoff'}><QuizOff pack={data} {knownNames} index={recognitionIndex} appVersion={APP_VERSION} invite={quizoffInvite} active={view==='quizoff'} onstate={next=>quizoffInfo=next} /></div>{/if}
  {#if openingChest}{#key openingChest.id}<chestKit.Opening chest={openingChest} catalogue={chestCatalogue} {maps} look={prefs.look} sound={prefs.chestSound!==false} waiting={chestsLeft.length} onopen={async id=>(await changeChests(chestKit.openChest(db,id,chestCatalogue))).chest} ondone={(id,card)=>run(()=>leaveChest(id,card))} onnext={id=>run(()=>nextChest(id))} onsound={on=>prefs.chestSound=on} onstate={next=>chestInfo=next} />{/key}{/if}
  {#if listen && data?.curriculum && !loading}{#await import('../lib/lytt/Lytt.svelte') then {default: Lytt}}{#key listen}<Lytt {db} {data} media={artworkMedia} {targets} {states} {reviews} units={listenUnits} closed={openNow.filter(item=>item.kind!=='lytt').map(item=>item.card)} question={lookup} request={listen} onclose={()=>listen=null} onreturn={returnToQuestion} onpass={()=>{if(lookup)passed=[...passed,lookup.key].slice(-10);}} onstate={next=>listenInfo=next}
    onpractise={(ids,title)=>run(()=>beginSession('mixed',{targetIds:ids,level:0,title:`Fra Lytt: ${title}`}))} onfail={failure=>{if(isConnectionError(failure))void reconnect();else void logEvent(db,'lytt',failure?.message || String(failure),'error').catch(()=>{});}} />{/key}{:catch}<div class="banner error" role="alert"><p>Lytt kunne ikke hentes. Åpne Atlas med nett én gang, og prøv igjen.</p><button class="quiet" onclick={()=>listen=null}>Lukk</button></div>{/await}{/if}
  {#if pendingDestruction==='logs'}<div class="card confirm" role="alert"><h2>Tømme diagnostikkloggen?</h2><p>Læringshistorikken beholdes. Den lokale diagnostikkloggen slettes.</p><button class="primary" onclick={()=>run(async()=>{await safety?.copy(db,{kind:'before',label:'Før loggen ble tømt',force:true}).catch(()=>{});await clearLogs(db);pendingDestruction='';await refresh();})}>Tøm diagnostikkloggen</button><button class="secondary" onclick={()=>pendingDestruction=''}>Avbryt</button></div>{/if}
</main>
<Feedback context={()=>({appVersion:APP_VERSION,view,packageId:data?.id,packageVersion:data?.version,target:view==='spill'?gameInfo?.card || null:view==='me' && training?trainingInfo?.card || null:current && view!=='quizoff'?{id:current.id,prompt:current.prompt,mode:current.mode,entityId:current.entityId}:null,session:sessionScreen && view==='today'?{index:session?.index,total:session?.queue.length,revealed,correct,usedHint}:null,focus:JSON.parse(JSON.stringify(prefs)),selfApproved:selfApprovals(targets,reviews),offlineTest,error,quizoff:view==='quizoff' && quizoffInfo?{code:quizoffInfo.code,phase:quizoffInfo.phase,question:quizoffInfo.question,total:quizoffInfo.total,status:quizoffInfo.status}:null,game:view==='spill'?gameInfo:null,training:view==='me' && training?trainingInfo:null,listen:listen?listenInfo:null,entry:view==='atlas'?entry?.id || (query.trim()?`søk: ${query.trim()}`:null):null,chest:openingChest?chestInfo:null,album:view==='atlas' && atlasTab==='samlingen'?{...album}:null})}/>
{#if toast}<div id="toast" class="toast" role="status" aria-live="polite"><span>{toast}</span><button class="quiet" aria-label="Lukk melding" onclick={()=>toast=''}>×</button></div>{/if}
