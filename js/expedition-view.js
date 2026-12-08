/* Patch a local view in place: unchanged scene frames must never be detached. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ExpeditionView = api;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  const frameStates=new WeakMap();
  const samePresentation=(a,b)=>a&&a.kind===b.kind&&a.station===b.station&&a.language===b.language;
  function frameTarget(current,incoming){
    const field=current.classList.contains('field-frame'),earth=current.classList.contains('earth-frame');if(!field&&!earth)return null;
    try{
      const base=current.ownerDocument.baseURI,origin=new URL(base).origin;
      const before=new URL(current.getAttribute('src'),base),after=new URL(incoming.getAttribute('src'),base);
      const kind=field?'field':'earth',station=field?after.searchParams.get('station'):null,language=after.searchParams.get('lang');
      const previous=frameStates.get(current)||{kind,station:field?before.searchParams.get('station'):null,language:before.searchParams.get('lang')};
      if(before.origin!==origin||after.origin!==origin||!before.pathname.endsWith(field?'/field-frame.html':'/globe-frame.html')||after.searchParams.get('client')==='mobile'||!['zh','en'].includes(previous.language)||!['zh','en'].includes(language))return null;
      if(field&&(!/^a0[123]$/.test(before.searchParams.get('station'))||!/^a0[123]$/.test(station)))return null;
      if(field){before.searchParams.delete('station');after.searchParams.delete('station');}before.searchParams.delete('lang');after.searchParams.delete('lang');before.searchParams.sort();after.searchParams.sort();
      return before.href===after.href?{kind,station,language,previous}:null;
    }catch(error){return null;}
  }
  function reusableFrame(current,incoming){
    const target=frameTarget(current,incoming);if(!target)return false;
    if(samePresentation(target.previous,target))return true;
    try{const api=current.contentWindow?.[target.kind==='field'?'PolarFieldFrame':'PolarEarthFrame'];
      return api?.version===1&&api.canReuse()===true&&(target.kind==='earth'?typeof api.setLanguage==='function':typeof api.setPresentation==='function'||target.previous.language===target.language&&typeof api.setStation==='function');}
    catch(error){return false;}
  }
  function updateFrame(current,incoming){
    if(current.tagName!=='IFRAME')return true;
    const previous=frameStates.get(current);
    if(!previous&&current.getAttribute('src')===incoming.getAttribute('src'))return true;
    const target=frameTarget(current,incoming);if(!target)return false;
    if(samePresentation(target.previous,target))return true;
    try{
      const api=current.contentWindow?.[target.kind==='field'?'PolarFieldFrame':'PolarEarthFrame'];let accepted=false;
      if(api?.version===1){if(target.kind==='earth')accepted=api.setLanguage?.(target.language)===true;else if(typeof api.setPresentation==='function')accepted=api.setPresentation({station:target.station,language:target.language})===true;else if(target.previous.language===target.language)accepted=api.setStation?.(target.station)===true;}
      if(accepted){frameStates.set(current,{kind:target.kind,station:target.station,language:target.language});return true;}
    }catch(error){}
    return false;
  }
  function structuralKey(node) {
    const id = node.getAttribute('id');
    if (id) return 'id:' + id;
    const key = node.getAttribute('data-view-key');
    if (key) return 'key:' + key;
    // The leading class belongs to the renderer; finish hooks append classes.
    return 'class:' + (node.getAttribute('class') || '').trim().split(/\s+/)[0];
  }

  function compatible(current, incoming) {
    if (!current || current.nodeType !== incoming.nodeType) return false;
    if (current.nodeType !== 1) return true;
    if (current.tagName !== incoming.tagName || current.namespaceURI !== incoming.namespaceURI) return false;
    if (structuralKey(current) !== structuralKey(incoming)) return false;
    if(current.tagName!=='IFRAME')return true;
    if(!frameStates.has(current)&&current.getAttribute('src')===incoming.getAttribute('src'))return true;
    return reusableFrame(current,incoming);
  }

  function firstFrame(node) {
    if (node.nodeType === 1 && node.tagName === 'IFRAME') return node;
    for (const child of Array.from(node.childNodes)) {
      const frame = firstFrame(child);
      if (frame) return frame;
    }
    return null;
  }

  function keepReadyState(current, incoming) {
    if (!current.classList.contains('mission-stage') || !current.classList.contains('is-ready')) return false;
    const oldFrame = firstFrame(current), nextFrame = firstFrame(incoming);
    return !!oldFrame && !!nextFrame && compatible(oldFrame, nextFrame);
  }

  function attributes(current, incoming) {
    const ready = keepReadyState(current, incoming);
    const frame = current.tagName === 'IFRAME';
    for (const attr of Array.from(current.attributes)) {
      if (!incoming.hasAttribute(attr.name)) current.removeAttribute(attr.name);
    }
    for (const attr of Array.from(incoming.attributes)) {
      // Even assigning the same src can restart a browsing context.
      if (frame && attr.name === 'src') continue;
      let value = attr.value;
      if (ready && attr.name === 'class' && !value.split(/\s+/).includes('is-ready')) value += ' is-ready';
      if (current.getAttribute(attr.name) !== value) current.setAttribute(attr.name, value);
    }
  }

  function patchNode(current, incoming) {
    if (current.nodeType === 1) {
      attributes(current, incoming);
      patchChildren(current, incoming);
    } else if (current.nodeValue !== incoming.nodeValue) {
      current.nodeValue = incoming.nodeValue;
    }
  }

  function patchChildren(parent, source) {
    const incoming = Array.from(source.childNodes);
    let current = parent.firstChild;
    for (let index = 0; index < incoming.length; index++) {
      const next = incoming[index];
      if (!current) {
        parent.appendChild(next.cloneNode(true));
        continue;
      }
      if (!compatible(current, next)) {
        const remaining = incoming.slice(index + 1);
        // Inserting an error banner before a scene must not replace the scene.
        if (remaining.some(node => compatible(current, node))) {
          parent.insertBefore(next.cloneNode(true), current);
          continue;
        }
        // Removing an obsolete prefix leaves the following scene where it is.
        let candidate = current.nextSibling;
        while (candidate && !compatible(candidate, next)) {
          if (remaining.some(node => compatible(candidate, node))) break;
          candidate = candidate.nextSibling;
        }
        if (candidate && compatible(candidate, next)) {
          while (current !== candidate) {
            const following = current.nextSibling;
            parent.removeChild(current);
            current = following;
          }
        } else {
          const replacement = next.cloneNode(true);
          parent.replaceChild(replacement, current);
          current = replacement.nextSibling;
          continue;
        }
      }
      if(!updateFrame(current,next)){
        current.closest?.('.mission-stage')?.classList.remove('is-ready');
        const replacement=next.cloneNode(true);parent.replaceChild(replacement,current);current=replacement.nextSibling;continue;
      }
      patchNode(current, next);
      current = current.nextSibling;
    }
    while (current) {
      const following = current.nextSibling;
      parent.removeChild(current);
      current = following;
    }
  }

  function render(container, html) {
    if (!container || !container.ownerDocument) throw new TypeError('A view container is required');
    const template = container.ownerDocument.createElement('template');
    template.innerHTML = html;
    patchChildren(container, template.content);
    return container;
  }

  function renderDraft(container, draft) {
    if (!container || !container.ownerDocument) throw new TypeError('A view container is required');
    if (!draft || draft === container || draft.ownerDocument !== container.ownerDocument || ![1, 11].includes(draft.nodeType)) throw new TypeError('A same-document draft is required');
    // The app already parsed and finished this detached draft. Patch from it
    // directly instead of serializing and parsing the same nodes a second time.
    patchChildren(container, draft);
    return container;
  }

  const routes = new WeakMap();
  function routeState(node, active) {
    if (node.nodeType === 1) {
      const id = node.getAttribute(active ? 'data-suspended-id' : 'id');
      if (id) { node.setAttribute(active ? 'id' : 'data-suspended-id', id); node.removeAttribute(active ? 'data-suspended-id' : 'id'); }
    }
    for (const child of Array.from(node.childNodes)) routeState(child, active);
  }
  function pageFor(container, key) {
    if (!container || !container.ownerDocument) throw new TypeError('A route container is required');
    let pages = routes.get(container);
    if (!pages) { pages = new Map(); routes.set(container, pages); }
    // Only the four 3D routes persist. All ordinary pages reuse one bounded slot.
    const slot = ['dashboard', 'hardware', 'network', 'globe'].includes(key) ? key : 'ui';
    let page = pages.get(slot);
    if (!page) {
      page = container.ownerDocument.createElement('div');
      page.setAttribute('class', 'route-page'); page.setAttribute('data-route-page', slot);
      page.setAttribute('hidden', ''); page.setAttribute('inert', ''); page.setAttribute('aria-hidden', 'true');
      pages.set(slot, page); container.appendChild(page);
    }
    return {pages,page};
  }
  function prepare(container, key, draft) {
    if (!['dashboard', 'hardware', 'network', 'globe'].includes(key)) return null;
    const {page}=pageFor(container,key);
    if(draft&&page.hasAttribute('hidden')&&!page.childNodes.length){renderDraft(page,draft);routeState(page,false);}
    return page;
  }
  function route(container, key) {
    const {pages,page}=pageFor(container,key);
    for (const current of pages.values()) {
      const active = current === page;
      routeState(current, active);
      if (active) { current.removeAttribute('hidden'); current.removeAttribute('inert'); current.removeAttribute('aria-hidden'); }
      else { current.setAttribute('hidden', ''); current.setAttribute('inert', ''); current.setAttribute('aria-hidden', 'true'); }
    }
    return page;
  }
  return Object.freeze({ render, renderDraft, route, prepare });
});
