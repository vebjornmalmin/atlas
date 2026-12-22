export const FEEDBACK_VERSION = 1;
export function openFeedbackDatabase(name = 'atlas-feedback') {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(name,1);
    request.onupgradeneeded=()=>request.result.createObjectStore('reports',{keyPath:'id'});
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{request.result.onversionchange=()=>request.result.close();resolve(request.result);};
  });
}
export function feedbackRecord(comment,context,screenshot,now=new Date()) {
  if(!comment.trim())throw new Error('Skriv en tilbakemelding først.');
  if(comment.length>5000)throw new Error('Tilbakemeldingen må være kortere enn 5000 tegn.');
  if(!/^data:image\/png;base64,/.test(screenshot))throw new Error('Skjermbildet mangler. Prøv å ta det på nytt.');
  return {format:'atlas-feedback',version:FEEDBACK_VERSION,id:crypto.randomUUID(),createdAt:now.toISOString(),comment:comment.trim(),context:JSON.parse(JSON.stringify(context)),screenshot};
}
export function feedbackText(report) {
  const {screenshot,...text}=report;
  return `Tilbakemelding til Atlas\n\n${report.comment}\n\nSkjermbilde: atlas-${report.id}.png\n\nKontekst:\n${JSON.stringify(text,null,2)}`;
}
export function saveFeedback(db,record) {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('reports','readwrite');
    tx.objectStore('reports').put(record);
    tx.oncomplete=()=>resolve(record);
    tx.onabort=()=>reject(tx.error || new Error('Tilbakemeldingen kunne ikke lagres.'));
  });
}
export function listFeedback(db) {
  return new Promise((resolve,reject)=>{
    const request=db.transaction('reports').objectStore('reports').getAll();
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>resolve(request.result.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)));
  });
}
/** Mixed colours reach the screenshot as «color(srgb …)», which html2canvas cannot read. Same colour, older spelling. */
export function plainColours(value) {
  return String(value).replace(/color\(srgb\s+([^)]+)\)/g,(_,parts)=>{
    const [r,g,b,alpha='1']=parts.replace('/',' ').trim().split(/\s+/).map(part=>part==='none'?'0':part);
    const channel=part=>Math.round(255*Math.min(1,Math.max(0,part.endsWith('%')?parseFloat(part)/100:Number(part))));
    return `rgba(${channel(r)}, ${channel(g)}, ${channel(b)}, ${alpha.endsWith('%')?parseFloat(alpha)/100:Number(alpha)})`;
  });
}
const COLOUR_STYLES=['color','background-color','background-image','border-top-color','border-right-color','border-bottom-color','border-left-color','text-decoration-color','box-shadow','text-shadow','-webkit-text-stroke-color'];
async function pictureOf(source,bounds,scale) {
  const drawing=new Image();drawing.src=source;await drawing.decode();
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(bounds.width*scale);canvas.height=Math.ceil(bounds.height*scale);
  canvas.getContext('2d').drawImage(drawing,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/png');
}
export async function captureFeedbackScreen() {
  const {default:html2canvas}=await import('html2canvas');
  const scale=Math.min(2,window.devicePixelRatio || 1,Math.sqrt(2500000/(innerWidth*innerHeight)));
  const canvas=await html2canvas(document.body,{
    width:innerWidth,height:innerHeight,x:scrollX,y:scrollY,windowWidth:innerWidth,windowHeight:innerHeight,
    scrollX,scrollY,scale,logging:false,useCORS:false,allowTaint:false,
    backgroundColor:getComputedStyle(document.documentElement).backgroundColor,
    ignoreElements:element=>element.hasAttribute('data-feedback-ui'),
    // Closed sections are drawn as they look: html2canvas would otherwise paint their hidden contents.
    onclone:async document=>{
      const freeze=document.createElement('style');freeze.textContent='*,*::before,*::after{animation:none!important;transition:none!important}details:not([open])>:not(summary){display:none!important}';document.head.appendChild(freeze);
      for(const element of document.querySelectorAll('*')) {
        const styles=document.defaultView?.getComputedStyle(element);
        if(styles)for(const key of COLOUR_STYLES){const value=styles.getPropertyValue(key);if(value?.includes('color('))element.style.setProperty(key,plainColours(value),'important');}
      }
      // The clone has no feedback button, so its icon must not be counted when pairing the drawings.
      const originalsList=[...window.document.querySelectorAll('svg')].filter(svg=>!svg.closest('[data-feedback-ui]'));
      const clones=[...document.querySelectorAll('svg')];
      for(const [svgIndex,svg] of clones.entries()) {
        const original=originalsList[svgIndex];
        if(!original)continue;
        const nodes=[svg,...svg.querySelectorAll('*')];
        const originals=[original,...original.querySelectorAll('*')];
        nodes.forEach((node,index)=>{
          const styles=window.getComputedStyle(originals[index]);
          for(const key of ['fill','stroke','stroke-width','opacity'])node.setAttribute(key,plainColours(styles.getPropertyValue(key)));
        });
        const image=document.createElement('img');
        const bounds=original.getBoundingClientRect();
        svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
        svg.setAttribute('width',String(bounds.width));svg.setAttribute('height',String(bounds.height));
        const source='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
        // On iPhone html2canvas leaves drawings out unless they are ordinary pictures. Only what is on the screen is worth the time.
        const seen=bounds.width && bounds.height && bounds.bottom>0 && bounds.top<innerHeight && bounds.right>0 && bounds.left<innerWidth;
        image.src=seen?await pictureOf(source,bounds,scale).catch(()=>source):source;
        // A picture that has not loaded yet when html2canvas measures the page is left out, so each one is waited for.
        if(seen)await image.decode().catch(()=>{});
        image.width=bounds.width;image.height=bounds.height;image.style.cssText=`display:block;width:${bounds.width}px;height:${bounds.height}px;`; 
        svg.replaceWith(image);
      }
    }
  });
  return canvas.toDataURL('image/png');
}
