const DATA = [
  {id:1, title:"Talk to Me", year:2022, genre:"psychological thriller", rating:7.0, desc:"Группа молодых людей вызывает дух через загадочный предмет; игра нарастания ужаса и трагедии.", trailer:"https://www.youtube.com/embed/aLAKJu9aJys?si=VU27ym20320XXbcY"},
  {id:2, title:"Smile", year:2022, genre:"Supernatural horror", rating:6.8, desc:"После свидания с пугающим событием женщина замечает, что вокруг людей появляется зловещая улыбка, ведущая к катастрофе.", trailer:"https://www.youtube.com/embed/BcDK7lkzzsU?si=zkB5WAXNWEziK6BA"},
  {id:3, title:"X", year:2022, genre:"Slasher horror", rating:6.7, desc:"Съёмочная группа приезжает в загородный дом пожилой пары; жанровая смесь слэшера и мета‑кино с острыми поворотами.", trailer:"https://www.youtube.com/embed/Awg3cWuHfoc?si=Inn7Pncnt3HtbgTW"},
  {id:4, title:"Barbarian", year:2022, genre:"thriller", rating:6.5, desc:"Женщина оказывается в арендуемом доме и сталкивается с серией всё более тревожных и сюрреалистичных открытий.", trailer:"https://www.youtube.com/embed/Dr89pmKrqkI?si=i3tExI-fIKnTP4jQ"},
  {id:5, title:"Evil Dead Rise", year:2023, genre:"Supernatural horror", rating:6.9, desc:"Древнее зло пробуждается в многоквартирном доме: плотный, агрессивный и визуально жестокий хоррор.", trailer:"https://www.youtube.com/embed/smTK_AeAPHs?si=LAxLEI5l0PlV-2S_"},
  {id:6, title:"Infinity Pool", year:2023, genre:"psychological horror", rating:6.2, desc:"Путешествие в роскошный курорт превращается в эстетский и жестокий эксперимент над моралью и телом.", trailer:"https://www.youtube.com/embed/PVnIMvVEkrA?si=GsybuCGEorzNarc7"}
];


document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const catalog = document.getElementById('catalog');
  const cardTpl = document.getElementById('cardTpl');
  const yearSpan = document.getElementById('year');
  const filterPanel = document.getElementById('filterPanel');
  const openFilter = document.getElementById('openFilter');
  const openSaved = document.getElementById('openSaved');
  const savedPanel = document.getElementById('savedPanel');
  const savedList = document.getElementById('savedList');
  const modal = document.getElementById('modal');
  const modalClose = document.getElementById('modalClose');
  const modalContent = document.getElementById('modalContent');

  yearSpan.textContent = new Date().getFullYear();

  if(localStorage.getItem('theme') === 'light'){ root.classList.add('light'); themeToggle.checked = true; }
  themeToggle.addEventListener('change', () => {
    if(themeToggle.checked){ root.classList.add('light'); localStorage.setItem('theme','light'); }
    else { root.classList.remove('light'); localStorage.setItem('theme','dark'); }
    drawCanvas();
  });

  // Корректный toggle панели: явное управление hidden и aria-expanded
  function setPanelState(panelId, open){
    const panel = document.getElementById(panelId);
    if(!panel) return;
    panel.hidden = !open;
    const triggers = document.querySelectorAll(`[aria-controls="${panelId}"]`);
    triggers.forEach(t => t.setAttribute('aria-expanded', String(open)));
  }

  openFilter.addEventListener('click', () => setPanelState('filterPanel', filterPanel.hidden));
  openSaved.addEventListener('click', () => setPanelState('savedPanel', savedPanel.hidden));

  // close buttons (data-close must match id)
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-close]');
    if(btn){
      const id = btn.getAttribute('data-close');
      setPanelState(id, false);
    }
  });

  // preload local poster helper
  function preloadLocalPoster(id){
    return new Promise(resolve=>{
      const src = `images/${id}.jpg`;
      const img = new Image();
      let settled = false;
      img.onload = ()=> { if(!settled){ settled = true; resolve({ok:true,src}); } };
      img.onerror = ()=> { if(!settled){ settled = true; resolve({ok:false}); } };
      // set src after handlers to avoid missing events in some browsers
      img.src = src;
      // fallback timeout to avoid hanging too long on weird filesystems
      setTimeout(()=>{ if(!settled){ settled = true; resolve({ok:false}); } }, 900);
    });
  }

  // async render with local fallback
  async function render(list){
    catalog.innerHTML = '';
    for(const item of list){
      const el = cardTpl.content.cloneNode(true);
      el.querySelector('.title').textContent = item.title;
      el.querySelector('.meta').textContent = `${item.year} · ${genreName(item.genre)} · ${item.rating}`;
      el.querySelector('.desc').textContent = item.desc;
      const poster = el.querySelector('.poster');

      // попытка локального постера, иначе фоллбек к Unsplash
      try{
        const res = await preloadLocalPoster(item.id);
        if(res.ok){
          poster.style.backgroundImage = `linear-gradient(180deg, rgba(0,0,0,0.36), rgba(0,0,0,0.64)), url('${res.src}')`;
        } else {
          poster.style.backgroundImage = `linear-gradient(180deg, rgba(0,0,0,0.36), rgba(0,0,0,0.64)), url('https://images.unsplash.com/photo-1504198453319-5ce911bafcde?auto=format&fit=crop&w=800&q=60&sig=${item.id}')`;
        }
      } catch (e) {
        poster.style.backgroundImage = `linear-gradient(180deg, rgba(0,0,0,0.36), rgba(0,0,0,0.64)), url('https://images.unsplash.com/photo-1504198453319-5ce911bafcde?auto=format&fit=crop&w=800&q=60&sig=${item.id}')`;
      }

      el.querySelector('[data-action="watch"]').addEventListener('click', ()=> openTrailer(item));
      el.querySelector('[data-action="save"]').addEventListener('click', (e)=>{
        toggleSaved(item.id);
        e.currentTarget.textContent = isSaved(item.id) ? 'Сохранено' : 'В избранное';
        updateSavedList();
      });
      catalog.appendChild(el);
    }
  }

  render(DATA);

  // search & filters
  const search = document.getElementById('search');
  const sort = document.getElementById('sort');
  const genreFilter = document.getElementById('genreFilter');
  const yearFrom = document.getElementById('yearFrom');
  const applyFilters = document.getElementById('applyFilters');
  const clearFilters = document.getElementById('clearFilters');

  function applyAll(){
    let out = DATA.slice();
    const q = search.value.trim().toLowerCase();
    if(q) out = out.filter(i => (i.title + ' ' + i.desc + ' ' + i.year).toLowerCase().includes(q));
    const g = genreFilter.value; if(g) out = out.filter(i => i.genre === g);
    const yf = parseInt(yearFrom.value); if(!isNaN(yf)) out = out.filter(i => i.year >= yf);
    const s = sort.value;
    if(s === 'new') out.sort((a,b)=> b.year - a.year);
    if(s === 'rating') out.sort((a,b)=> b.rating - a.rating);
    if(s === 'popular') out.sort((a,b)=> b.rating - a.rating);
    render(out);
  }

  search.addEventListener('input', debounce(applyAll,250));
  sort.addEventListener('change', applyAll);
  applyFilters.addEventListener('click', applyAll);
  clearFilters.addEventListener('click', ()=>{
    genreFilter.value=''; yearFrom.value=''; search.value=''; applyAll();
  });

  // saved
  function savedKey(){ return 'horror_saved_v1'; }
  function getSaved(){ return JSON.parse(localStorage.getItem(savedKey())||'[]'); }
  function isSaved(id){ return getSaved().includes(id); }
  function toggleSaved(id){
    const arr = getSaved();
    const idx = arr.indexOf(id);
    if(idx===-1) arr.push(id); else arr.splice(idx,1);
    localStorage.setItem(savedKey(), JSON.stringify(arr));
  }
  function updateSavedList(){
    const arr = getSaved();
    savedList.innerHTML = '';
    if(arr.length===0){ savedList.innerHTML = '<p class="muted">Пока пусто — нажмите «В избранное» на карточке.</p>'; return; }
    arr.forEach(id=>{
      const item = DATA.find(d=>d.id===id);
      if(!item) return;
      const node = document.createElement('div');
      node.className = 'saved-item';
      node.innerHTML = `<strong>${item.title}</strong> <span class="muted">(${item.year})</span> <button class="btn ghost small unsave" data-unst="${id}">Убрать</button>`;
      node.querySelector('.unsave').addEventListener('click', (e)=>{
        const rid = parseInt(e.currentTarget.getAttribute('data-unst'));
        toggleSaved(rid); updateSavedList();
      });
      savedList.appendChild(node);
    });
  }
  updateSavedList();
// Функции овечаюшье за трейлер
function openTrailer(item){
  modalContent.innerHTML = `
    <div class="video-wrapper">
      <iframe id="trailer-iframe"
        src="${item.trailer}"
        title="Трейлер ${item.title}"
        frameborder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen></iframe>
    </div>`;
  modal.setAttribute('aria-hidden','false');
}
function closeModal() {
  modal.setAttribute('aria-hidden','true');
  const iframe = modalContent.querySelector('#trailer-iframe');
  if(iframe) iframe.src = '';
  modalContent.innerHTML = '';
}
// 
if(modalClose) modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => { if(e.target === modal) closeModal(); });

  // keyboard behavior
  document.addEventListener('keydown', (e)=>{
    if(e.key === 'Escape'){ modal.setAttribute('aria-hidden','true'); modalContent.innerHTML=''; setPanelState('filterPanel', false); setPanelState('savedPanel', false); }
    if(e.key && e.key.toLowerCase() === 'f'){ openFilter.click(); }
  });

  // poster animation
  setInterval(()=> {
    document.querySelectorAll('.poster').forEach((p,idx)=>{
      p.style.transform = `scale(${1 + Math.sin((Date.now()/1800)+(idx))*0.015})`;
      p.style.transition = 'transform 900ms ease';
    });
  }, 700);

  // debounce helper
  function debounce(fn, t){ let timer; return (...a)=>{ clearTimeout(timer); timer=setTimeout(()=>fn(...a), t); }; }

  // canvas bg
  const canvas = document.getElementById('bgCanvas');
  const ctx = canvas.getContext('2d');

  function fitCanvas(){
    const hero = document.getElementById('hero');
    if(!hero) return;
    canvas.style.width = hero.clientWidth + 'px';
    canvas.style.height = hero.clientHeight + 'px';
    resizeCanvas();
  }

  function resizeCanvas(){
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    drawCanvas();
  }

  function drawCanvas(){
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if(!w||!h) return;
    ctx.clearRect(0,0,w,h);
    const light = document.documentElement.classList.contains('light');

    const g = ctx.createLinearGradient(0,0,w,h);
    g.addColorStop(0, light? '#fff7f6' : '#050608');
    g.addColorStop(1, light? '#f0eef6' : '#0a0d10');
    ctx.fillStyle = g; ctx.fillRect(0,0,w,h);

    for(let L=0; L<6; L++){
      ctx.beginPath();
      ctx.fillStyle = `rgba(5,6,8,${0.04 + L*0.04})`;
      const step = w/(6+L);
      ctx.moveTo(0, h*(0.6 + L*0.03));
      for(let x=0; x<=w; x+=step){
        const y = h*(0.55 + Math.sin((x/40)+(Date.now()/7500*(L+1)))*0.02) + L*6;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h); ctx.lineTo(0,h); ctx.closePath(); ctx.fill();
    }

    for(let i=0;i<9;i++){
      const x = (i*97)%w + Math.sin(Date.now()/1800+i)*30;
      const y = h*(0.18 + (i%3)*0.16);
      ctx.beginPath();
      ctx.fillStyle = light? `rgba(200,30,30,0.04)` : `rgba(255,40,40,0.05)`;
      ctx.ellipse(x,y,6+(i%3)*4, (6+(i%3)*4)*0.6,0,0,Math.PI*2);
      ctx.fill();
    }

    const v = ctx.createRadialGradient(w/2,h/2, Math.min(w,h)*0.3, w/2,h/2, Math.max(w,h));
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, light ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.72)');
    ctx.fillStyle = v; ctx.fillRect(0,0,w,h);
  }

  window.addEventListener('resize', debounce(fitCanvas, 120));
  fitCanvas();
  window.requestAnimationFrame(drawCanvas);
  new ResizeObserver(fitCanvas).observe(document.getElementById('hero'));

  function genreName(code){ return {slasher:'Слэшер',ghost:'Призраки',cult:'Культ',monster:'Монстр',foundfootage:'Записи'}[code]||code; }
});
