import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Box as BoxIcon, Camera, ChevronRight, CircleHelp,
  Compass, Download, Expand, FileText, Focus, Images, Layers3, Moon, Mouse, Move, RotateCcw, ScanLine, Shrink, SlidersHorizontal, Sun, X,
} from 'lucide-react';
import '@fontsource-variable/manrope';
import '@fontsource-variable/playfair-display';
import { assemblySteps, kavis, lightGroups, lightProfiles, palette, pieces, views, type LightGroup, type LightingMode, type LightingSettings, type MaterialId } from './project';
import { experiences, getExperience, type Experience } from './routes';
import type { Selection } from './scene/geometry';
import './style.css';

const Scene = lazy(() => import('./scene/Scene'));
const textureFiles: Partial<Record<MaterialId, string>> = { oak: 'oak', plaster: 'plaster', stone: 'floor', fabric: 'fabric', clay: 'clay' };
const asset = (path: string) => import.meta.env.BASE_URL + path;
const hostedSite = new URL('https://interspace-esik-kafe.g-l-adl-kull-7745.chatgpt.site');
const archive = (name: string) => location.hostname === hostedSite.hostname ? asset('teslim/' + name) : new URL('/teslim/' + name, hostedSite).href;
const materialEntries = Object.entries(palette) as [MaterialId, typeof palette[MaterialId]][];
type Panel = 'guide' | 'design' | 'review' | null;
type Inspector = 'materials' | 'lighting' | 'preparation';
const modes = { day: 'Gündüz', night: 'Gece' } as const;
const cameraIndex = (id: (typeof views)[number]['id']) => views.findIndex(view => view.id === id);

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="viewer-fallback">
      <img alt="Eşik Kafe giriş aksının uygulama görüntüsü" src={asset('stills/entry.webp')}/>
      <p>Bu cihazda 3B görünüm açılamadı. Sahneyi WebGL 2 destekli bir tarayıcıyla açabilirsin.</p>
    </div>;
  }
}

function Swatch({ id, large = false }: { id:MaterialId; large?:boolean }) {
  const file = textureFiles[id];
  const image = file ? `url("${asset('textures/' + file + '-color.webp')}")` : undefined;
  return <i aria-hidden className={'swatch ' + (large ? 'large' : '')} style={{backgroundColor: palette[id].swatch, backgroundImage: image, backgroundBlendMode: id === 'fabric' ? 'multiply' : 'soft-light'}} />;
}

function ModeSwitch({ selected, onChange, label, dark = false }: { selected: LightingMode; onChange: (mode: LightingMode) => void; label: string; dark?: boolean }) {
  return <div className={'mode-switch' + (dark ? ' mode-dark' : '')} role="group" aria-label={label}>
    <button type="button" aria-pressed={selected === 'day'} onClick={()=>onChange('day')}><Sun size={15}/>Gündüz</button>
    <button type="button" aria-pressed={selected === 'night'} onClick={()=>onChange('night')}><Moon size={14}/>Gece</button>
  </div>;
}

function Dialog({ panel, close, lightingMode }: { panel:Panel; close:()=>void; lightingMode:LightingMode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [galleryMode,setGalleryMode] = useState<LightingMode>('day');
  useEffect(() => {
    const dialog = ref.current;
    if (panel && dialog && !dialog.open) {
      setGalleryMode(lightingMode);
      dialog.showModal();
    }
    if (!panel && dialog?.open) dialog.close();
  },[panel,lightingMode]);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      className={panel === 'guide' ? 'dialog' : 'dialog design-dialog'}
      onCancel={close}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
    >
      {panel && <div className="dialog-content">
        <button className="plain-button dialog-close" title="Kapat" aria-label="Kapat" onClick={close}><X size={21}/></button>
        {panel === 'guide' ? <>
          <span className="eyebrow modal-kicker">3B GEZİNME</span>
          <h2 id="dialog-title">Mekânda nasıl gezinilir?</h2>
          <dl className="help-list">
            <div><dt><Move size={18}/> Hareket</dt><dd><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> veya ok tuşları. Dokunmatik ekranda yön düğmelerini basılı tut.</dd></div>
            <div><dt><Mouse size={18}/> Etrafa bak</dt><dd>Sahneyi fareyle veya tek parmakla sürükle. <kbd>Q</kbd> ve <kbd>E</kbd> ile sola veya sağa dön.</dd></div>
            <div><dt><Focus size={18}/> Yüzey seç</dt><dd>Bir duvara, mobilyaya veya Kavis 01’in parçalarından birine tıkla ya da dokun.</dd></div>
            <div><dt><Camera size={18}/> Kamera değiştir</dt><dd>Sahnenin altındaki dört kayıtlı bakıştan birini seç.</dd></div>
          </dl>
        </> : panel === 'review' ? <>
          <span className="eyebrow modal-kicker">EŞİK KAFE / AŞAMA 1B</span>
          <h2 id="dialog-title">Sahne incelemesi</h2>
          <div className="review-toolbar">
            <ModeSwitch selected={galleryMode} onChange={setGalleryMode} label="Görüntü ışık profili"/>
            <a className="secondary-link" href={asset('teslim/esik-kafe-asama-1b.pdf')} download><Download size={17}/> Aşama 1B raporu</a>
            <a className="secondary-link" href={archive('esik-kafe-asama-1b-goruntuleri.zip')} download><Download size={17}/> Tüm görüntüler</a>
          </div>
          <div className="review-gallery">
            {views.map(item=>{
              const image = asset('teslim/asama-1b/' + galleryMode + '-' + item.id + '.webp');
              return <figure key={item.id}>
                <a className="review-image" href={image} target="_blank" rel="noreferrer" aria-label={item.name + ', ' + modes[galleryMode] + ' görüntüsünü aç'}>
                  <img src={image} alt={item.name + ' · ' + modes[galleryMode] + ' uygulama görüntüsü'} loading="lazy"/>
                  <span><Expand size={16}/></span>
                </a>
                <figcaption>{item.name}<small>{modes[galleryMode]}</small></figcaption>
              </figure>;
            })}
          </div>
          <p>Görüntüler WebGL uygulamasından aynı dört kayıtlı kamerayla alındı.</p>
        </> : <>
          <span className="eyebrow modal-kicker">INTERSPACE / AŞAMA 1B</span>
          <h2 id="dialog-title">Eşik Kafe tasarım dosyası</h2>
          <p>Batı cephesi boyunca içeri süzülen ışık, oturma hattını belirler. Bu hattın karşısındaki meşe kahve nişi ve kavisli servis tezgâhı mekânın odağını kurar.</p>
          <img className="plan-image" alt="80 m² Eşik Kafe’nin ölçülü yerleşim planı" src={asset('teslim/esik-kafe-plan-revizyon.png')}/>
          <div className="design-actions">
            <a className="primary-link" href={asset('teslim/esik-kafe-asama-1b.pdf')} download><Download size={17}/> Aşama 1B raporu</a>
            <a className="secondary-link" href={archive('esik-kafe-juri-incelemesi.pdf')} download><Download size={17}/> Jüri revizyonu raporu</a>
            <a className="secondary-link" href={archive('esik-kafe-tasarim-raporu.pdf')} download><Download size={17}/> Aşama 1 raporu ve yol haritası</a>
            <a className="secondary-link" href={archive('interspace-asama-1b-kaynak.zip')} download><Download size={17}/> Kaynak kod</a>
            <a className="secondary-link" href={archive('esik-kafe-asama-1b-goruntuleri.zip')} download><Download size={17}/> Ekran görüntüleri</a>
          </div>
          <h3>Kavis 01 · {pieces.length} bağımsız parça</h3>
          <ul className="dossier-parts">{pieces.map(piece=><li key={piece.id}><strong>{piece.name}</strong><span>{piece.size.map(value => Math.round(value * 1000)).join(' × ')} mm</span></li>)}</ul>
        </>}
      </div>}
    </dialog>
  );
}

function InspectorTabs({ selected, onChange, preparation }: { selected: Inspector; onChange: (value: Inspector) => void; preparation?: string }) {
  return <div className={'inspector-tabs' + (preparation ? ' has-preparation' : '')} role="group" aria-label="Mekân rehberi bölümleri">
    {preparation && <button type="button" aria-pressed={selected === 'preparation'} onClick={()=>onChange('preparation')}>{preparation}</button>}
    <button type="button" aria-pressed={selected === 'materials'} onClick={()=>onChange('materials')}><Layers3 size={15}/> Malzemeler</button>
    <button type="button" aria-pressed={selected === 'lighting'} onClick={()=>onChange('lighting')}><SlidersHorizontal size={15}/> Işık ayarları</button>
  </div>;
}

function LightPanel({ mode, settings, onChange, onTab, reset, preparation }: {
  mode: LightingMode; settings: LightingSettings; onChange: (value: LightingSettings) => void; onTab: (value: Inspector) => void; reset: () => void; preparation?: string;
}) {
  const values = Object.entries(lightGroups) as [LightGroup, string][];
  return <aside className="inspector" id="mekan-rehberi" aria-label="Işık ayarları">
    <InspectorTabs selected="lighting" onChange={onTab} preparation={preparation}/>
    <div className="inspector-copy">
      <h2>{modes[mode]} aydınlatması</h2>
      <p>Işık gruplarını sahnede ayrı ayrı ayarla.</p>
    </div>
    <div className="light-ranges">
      {values.map(([id,label])=><label key={id} className="light-range">
        <span>{label}<output>{settings.level[id]}%</output></span>
        <input type="range" min="0" max="150" step="1" value={settings.level[id]}
          aria-label={label}
          aria-valuetext={settings.level[id] + ' yüzde'}
          onChange={event=>onChange({...settings,level:{...settings.level,[id]:event.currentTarget.valueAsNumber}})}/>
      </label>)}
      <label className="light-range warm-range">
        <span>Armatür renk sıcaklığı<output>{settings.kelvin} K</output></span>
        <input type="range" min="2400" max="4600" step="50" value={settings.kelvin}
          aria-label="Armatür renk sıcaklığı"
          aria-valuetext={settings.kelvin + ' kelvin'}
          onChange={event=>onChange({...settings,kelvin:event.currentTarget.valueAsNumber})}/>
      </label>
    </div>
    <button type="button" className="profile-reset" onClick={reset}><RotateCcw size={15}/> Profili sıfırla</button>
  </aside>;
}

function MaterialPanel({ selection, focused, onMaterial, clear, onTab, preparation }: {
  selection: Selection | null; focused:MaterialId | null; onMaterial: (id:MaterialId)=>void; clear:()=>void; onTab: (value: Inspector) => void; preparation?: string;
}) {
  const id = focused ?? selection?.material;
  const piece = pieces.find(part => part.id === selection?.piece);
  return (
    <aside className="inspector" id="mekan-rehberi" aria-label="Mekân rehberi">
      <InspectorTabs selected="materials" onChange={onTab} preparation={preparation}/>
      {id || selection ? <div className="selected-detail" aria-live="polite">
        <button className="plain-button selection-clear" aria-label="Seçimi temizle" title="Seçimi temizle" onClick={clear}><X size={17}/></button>
        {id && <Swatch id={id} large/>}
        <h2>{selection?.label ?? (id && palette[id].name)}</h2>
        {piece ? <>
          <p>{piece.joint}</p>
          <dl className="detail-meta"><div><dt>Malzeme</dt><dd>{piece.materialNote ?? palette[piece.material].name}</dd></div><div><dt>Boyut</dt><dd>{piece.size.map(value=>Math.round(value*1000)).join(' × ')} mm</dd></div><div><dt>Montaj sırası</dt><dd>{piece.step} / {assemblySteps.length}</dd></div></dl>
        </> : id && <>
          <p>{palette[id].description}</p>
          <dl className="detail-meta"><div><dt>Bitiriş</dt><dd>{palette[id].finish}</dd></div><div><dt>Doku ölçeği</dt><dd>{palette[id].scale}</dd></div></dl>
        </>}
      </div> : <div className="inspector-copy">
        <h2>Malzeme paleti</h2>
        <p>Malzemeyi tanımak için listeden seç veya sahnede bir yüzeye dokun.</p>
      </div>}
      <div className="material-list">
        {materialEntries.map(([key,item])=><button type="button" className={'material-row ' + (id === key ? 'is-selected' : '')} key={key} aria-pressed={id===key} onClick={()=>onMaterial(key)}>
          <Swatch id={key}/><span><strong>{item.name}</strong><small>{item.use}</small></span><ChevronRight size={16} strokeWidth={1.55}/>
        </button>)}
      </div>
    </aside>
  );
}

function PreparationPanel({ experience, onTab, goTo, inspect }: {
  experience: Experience; onTab: (value: Inspector) => void; goTo: (index: number) => void; inspect: (part: Selection) => void;
}) {
  const assembly = experience.path === '/montaj';
  return <aside className="inspector preparation-panel" id="mekan-rehberi" aria-label={experience.title}>
    <InspectorTabs selected="preparation" onChange={onTab} preparation={assembly ? 'Kavis 01' : 'Servis'}/>
    <div className="inspector-copy">
      <h2>{assembly ? 'Montaj hazırlığı' : 'Kahve deneyimi'}</h2>
      <p>{assembly ? 'Parçalar ve montaj sırası incelemeye hazır. Sürükleyerek montaj sonraki aşamada.' : 'Servis ve oturma noktaları sahnede hazır. Sipariş akışı sonraki aşamada.'}</p>
    </div>
    {assembly ? <>
      <p className="assembly-metric">{pieces.length} parça · {assemblySteps.length} montaj adımı · {Math.round(kavis.seatHeight*100)} cm oturak</p>
      <div className="preparation-list">{assemblySteps.map((step,index)=><details key={step}>
        <summary><span>{index+1}.</span> {step}</summary>
        <div className="assembly-pieces">{pieces.filter(part=>part.step===index+1).map(part=><button key={part.id} onClick={()=>inspect({id:'kavis-'+part.id,label:part.name,material:part.material,piece:part.id})}>{part.name}<ChevronRight size={13}/></button>)}</div>
      </details>)}</div>
    </> : <div className="preparation-list">
      <button className="experience-camera" onClick={()=>goTo(cameraIndex('bar'))}><span><b>Servis tezgâhı</b><small>Sipariş ve içecek teslim noktaları</small></span><ChevronRight size={16}/></button>
      <button className="experience-camera" onClick={()=>goTo(cameraIndex('general'))}><span><b>Oturma alanı</b><small>Pencere bankı ve ortak masa</small></span><ChevronRight size={16}/></button>
    </div>}
  </aside>;
}

function App() {
  const [experience,setExperience] = useState(()=>getExperience(location.pathname));
  const [view,setView] = useState(()=>cameraIndex(experience.view));
  const [mode,setMode] = useState<LightingMode>('day');
  const [lighting,setLighting] = useState<LightingSettings>(lightProfiles.day);
  const [inspector,setInspector] = useState<Inspector>(experience.panel);
  const [request,setRequest] = useState(0);
  const [ready,setReady] = useState(false);
  const [free,setFree] = useState(false);
  const [selection,setSelection] = useState<Selection | null>(null);
  const [material,setMaterial] = useState<MaterialId | null>(null);
  const [panel,setPanel] = useState<Panel>(()=>location.hash === '#inceleme' ? 'review' : null);
  const [expanded,setExpanded] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const move = useRef(new Set<string>());
  const select = useCallback((picked:Selection)=>{setSelection(picked);setMaterial(null);setInspector('materials');},[]);
  const motion = useCallback(()=>setFree(true),[]);
  const markReady = useCallback(()=>setReady(true),[]);
  const clear = ()=>{setMaterial(null);setSelection(null);};
  const goTo = useCallback((index:number)=>{
    move.current.clear();
    setView(index);setRequest(previous=>previous+1);setFree(false);
    host.current?.focus({preventScroll:true});
  },[]);
  const applyExperience = useCallback((next:Experience)=>{
    setExperience(next);setInspector(next.panel);setPanel(null);
    setSelection(null);setMaterial(null);goTo(cameraIndex(next.view));
  },[goTo]);
  useEffect(()=>{
    const pop = ()=>applyExperience(getExperience(location.pathname));
    window.addEventListener('popstate',pop);
    return ()=>window.removeEventListener('popstate',pop);
  },[applyExperience]);
  const preparation = experience.path === '/montaj' ? 'Kavis 01' : experience.path === '/deneyim' ? 'Servis' : undefined;
  const switchMode = (next:LightingMode) => {
    if (next === mode) return;
    setMode(next);
    setLighting(lightProfiles[next]);
  };
  const toggleFullscreen = async()=>{
    if (expanded) {
      if (document.fullscreenElement) await document.exitFullscreen();
      setExpanded(false);
    } else {
      setExpanded(true);
      try { await host.current?.requestFullscreen?.(); } catch { /* the fixed layout supports mobile browsers without Fullscreen API */ }
    }
  };
  useEffect(()=>{
    const sync=()=>setExpanded(Boolean(document.fullscreenElement));
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape' && !document.fullscreenElement) setExpanded(false);};
    document.addEventListener('fullscreenchange',sync);
    document.addEventListener('keydown',key);
    return ()=>{document.removeEventListener('fullscreenchange',sync);document.removeEventListener('keydown',key);};
  },[]);
  const nudge=(key:string,enabled:boolean)=>{
    if (enabled) move.current.add(key); else move.current.delete(key);
    window.dispatchEvent(new Event('interspace-move'));
  };
  const fullIcon = expanded ? <Shrink size={19}/> : <Expand size={19}/>;
  const directions: [string, string, ReactNode][] = [
    ['w','İlerle',<ArrowUp size={17}/>],['a','Sola git',<ArrowLeft size={17}/>],['s','Geri git',<ArrowDown size={17}/>],['d','Sağa git',<ArrowRight size={17}/>],
  ];
  return <>
    <header className="site-header">
      <div className="header-inner">
        <button className="wordmark" aria-label="INTERSPACE, mekâna dön" onClick={()=>{goTo(0);setPanel(null);}}>
          <span className="logo-mark"><BoxIcon size={20} strokeWidth={1.45}/></span><span>INTER<span className="logotype-space">SPACE</span></span>
        </button>
        <nav aria-label="Proje">
          <button className="nav-link active" onClick={()=>{setPanel(null);document.getElementById('mekan')?.scrollIntoView({block:'start',behavior:'smooth'});}}>Mekân</button>
          <button className="nav-link" onClick={()=>setPanel('design')}>Tasarım dosyası</button>
        </nav>
        <span className="phase"><i/> Aşama 1B</span>
      </div>
    </header>
    <main className="page-shell" id="mekan">
      <section className="project-header" aria-labelledby="project-title">
        <div>
          <div className="eyebrow"><span className="eyebrow-line"/> İÇ MİMARİ · DİJİTAL PROTOTİP</div>
          <h1 id="project-title">Eşik Kafe<span>.</span></h1>
          <p>Gün ışığı, meşe ve kil arasında bir buluşma mekânı.</p>
        </div>
        <div className="project-stats">
          <div><b>80 <small>m²</small></b><span>İç mekân</span></div>
          <div><b>10</b><span>Oturma yeri</span></div>
          <div><b>4</b><span>Kamera açısı</span></div>
        </div>
      </section>
      <div className="layout">
        <div ref={host} className={'scene-panel' + (expanded?' expanded':'')} tabIndex={0} role="region" aria-label="Eşik Kafe interaktif 3B görünümü" data-ready={ready} data-lighting={mode}>
          <div className="canvas-host"><SceneBoundary><Suspense fallback={null}><Scene view={view} lighting={lighting} request={request} move={move} onSelect={select} onReady={markReady} onMotion={motion}/></Suspense></SceneBoundary></div>
          {!ready && <div className="loading-view"><ScanLine size={19}/><span>3B mekân yükleniyor</span></div>}
          <div className="viewer-top">
            <span className="viewer-label"><i/> CANLI 3B GÖRÜNÜM</span>
            <ModeSwitch selected={mode} onChange={switchMode} label="Sahne ışık profili" dark/>
            <div className="viewer-actions">
              <button className="glass-button" title="Gezinme yardımı" aria-label="Gezinme yardımı" onClick={()=>setPanel('guide')}><CircleHelp size={20}/></button>
              <button className="glass-button" title={expanded?'Tam ekrandan çık':'Tam ekran'} aria-label={expanded?'Tam ekrandan çık':'Tam ekran'} onClick={toggleFullscreen}>{fullIcon}</button>
            </div>
          </div>
          <div className="touch-controls" aria-label="Dokunmatik gezinme">
            {directions.map(([key,label,icon])=><button key={key} className={'glass-button direction key-'+key} aria-label={label}
              onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);nudge(key,true);}}
              onPointerUp={()=>nudge(key,false)} onPointerCancel={()=>nudge(key,false)} onLostPointerCapture={()=>nudge(key,false)}
            >{icon}</button>)}
          </div>
          {selection && <button className="mobile-pick" onClick={()=>document.getElementById('mekan-rehberi')?.scrollIntoView({block:'start',behavior:'smooth'})}>
            <Layers3 size={15}/><span>{selection.label}</span><ChevronRight size={14}/>
          </button>}
          <div className="viewer-bottom">
            <div className="view-label"><Compass size={17}/><span>{free?'Serbest gezinme':views[view].name}</span></div>
            <div className="keyboard-bar"><div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>Hareket</span></div><i/><div><Mouse size={15}/><span>Sürükle · Etrafa bak</span></div></div>
            <button type="button" className="glass-button reset" title="Kamerayı sıfırla" aria-label="Kamerayı sıfırla" onClick={()=>goTo(view)}><RotateCcw size={17}/></button>
          </div>
        </div>
        {inspector === 'preparation' ? <PreparationPanel experience={experience} onTab={setInspector} goTo={goTo} inspect={select}/> :
          inspector === 'lighting' ? <LightPanel mode={mode} settings={lighting} onChange={setLighting} onTab={setInspector} reset={()=>setLighting(lightProfiles[mode])} preparation={preparation}/> :
          <MaterialPanel selection={selection} focused={material} onMaterial={id=>{setMaterial(id);setSelection(null);}} clear={clear} onTab={setInspector} preparation={preparation}/>}
        <section className="views" aria-labelledby="views-title">
          <div className="section-title"><Camera size={18} strokeWidth={1.6}/><h2 id="views-title">Kamera açıları</h2>
            <button type="button" className="gallery-link" onClick={()=>setPanel('review')}><Images size={15}/> Ekran görüntüleri</button>
          </div>
          <div className="view-deck">
            {views.map((item,index)=><button className={'view-card' + (view===index?' is-active':'')} key={item.id} aria-pressed={view===index} onClick={()=>goTo(index)}>
              <div className="view-image"><img src={asset('stills/' + (mode === 'night' ? 'night-' : '') + item.id + '.webp')} alt="" loading={index>1?'lazy':'eager'}/>{view===index&&<span className="camera-indicator"><Focus size={14}/></span>}</div>
              <span className="view-text"><b>{item.name}</b><small>{item.caption}</small></span>
            </button>)}
          </div>
        </section>
        <button className="dossier-card" onClick={()=>setPanel('design')}>
          <span className="dossier-icon"><FileText size={22} strokeWidth={1.6}/></span><span><strong>Tasarım dosyası</strong><small>Ölçülü plan, rapor ve kaynaklar</small></span><ChevronRight size={17}/>
        </button>
      </div>
      <footer><span>INTERSPACE · Eşik Kafe</span><nav className="experience-links" aria-label="Deneyim rotaları">
        {experiences.map(next=><a key={next.path} href={next.path} aria-current={next.path===experience.path?'page':undefined}
          onClick={event=>{
            if(event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            if(location.pathname!==next.path || location.hash) history.pushState(null,'',next.path);
            applyExperience(next);
            document.getElementById('mekan')?.scrollIntoView({block:'start'});
          }}>{next.label}</a>)}
      </nav><span>Dijital Tasarım Teknikleri III</span></footer>
    </main>
    <Dialog panel={panel} close={()=>setPanel(null)} lightingMode={mode}/>
  </>;
}

createRoot(document.getElementById('root')!).render(<App/>);
