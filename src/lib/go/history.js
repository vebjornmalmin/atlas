// The short history of the game. Every paragraph is written from the sources named beside it, read 22 December 2026.
// Where they disagree or only give a rough time, the text says so.
const wiki = (title, path) => ({title: `${title}, Wikipedia (engelsk)`, url: `https://en.wikipedia.org/wiki/${path}`});
const SOURCES = {
  snl: {title: 'Go, Store norske leksikon', url: 'https://snl.no/go'},
  history: wiki('History of Go', 'History_of_Go'), arts: wiki('Four arts', 'Four_arts'), honinbo: wiki('Hon’inbō house', 'Honinbo_house'), kiin: wiki('Nihon Ki-in', 'Nihon_Ki-in'),
  fan: wiki('AlphaGo versus Fan Hui', 'AlphaGo_versus_Fan_Hui'), lee: wiki('AlphaGo versus Lee Sedol', 'AlphaGo_versus_Lee_Sedol'),
  rules: {title: 'Comparison of rules, British Go Association', url: 'https://www.britgo.org/rules/compare.html'}
};
export const HISTORY = [
  {title: 'Kina', sources: ['snl', 'history', 'arts'], text: ['Go kommer fra Kina, der det heter weiqi. Hvor gammelt det er, vet ingen sikkert. Store norske leksikon skriver mer enn 4000 år. Den eldste omtalen man vanligvis viser til, står i krøniken Zuo zhuan fra omkring 300-tallet f.Kr., om en hendelse i 548 f.Kr.', 'De eldste brettene som er funnet, er rundt 2000 år gamle, og et av dem har 17 × 17 linjer. Et brett med dagens 19 × 19 er kjent fra Sui-dynastiet (581–618). Senere ble spillet regnet som en av de fire kunstene en lærd skulle kunne, sammen med musikk, kalligrafi og maling.']},
  {title: 'Korea', sources: ['snl', 'history'], text: ['I Korea heter spillet baduk. Når det kom dit, er usikkert. Fra slutten av 1500-tallet spilte man en egen variant, sunjang baduk, der flere steiner sto på brettet fra start. Den ble borte på 1900-tallet. Go er i dag særlig populært i Sør-Korea.']},
  {title: 'Japan', sources: ['snl', 'history', 'honinbo', 'kiin'], text: ['Spillet kom til Japan rundt år 700, trolig gjennom Korea. Navnet go er japansk. På 1600-tallet blomstret det: Fire skoler fikk støtte fra shogunen, og den mest kjente, Hon’inbō, ble grunnlagt av munken Sansa og regnes fra 1612.', 'Det japanske go-forbundet, Nihon Ki-in, ble stiftet i 1924. I Norge er det spilt norgesmesterskap siden 1978.']},
  {title: 'AlphaGo i 2016', sources: ['fan', 'lee'], text: ['Lenge var go for vanskelig for datamaskiner. I oktober 2015 slo programmet AlphaGo fra Google DeepMind europamesteren Fan Hui 5–0. Det var første gang et program slo en profesjonell spiller på fullt brett uten handikap.', 'I mars 2016 møtte AlphaGo sørkoreanske Lee Sedol i Seoul og vant 4–1. Lee vant det fjerde partiet, med et uventet trekk i midten av brettet. I det andre partiet hadde AlphaGo selv spilt et trekk som overrasket ekspertene.', 'Motspilleren i Atlas er noe helt annet. Den er et lite program som bare regner på telefonen din, og den er langt svakere enn AlphaGo.']}
];
export const sourcesFor = ids => ids.map(id => SOURCES[id]);
export const RULE_SOURCE = SOURCES.rules;
