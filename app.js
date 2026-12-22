'use strict';
const storage={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const moon='<path d="M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13Z"/>';
const sun='<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>';
function syncTheme(){const dark=document.documentElement.dataset.theme==='dark';document.querySelectorAll('.theme-toggle').forEach(b=>{b.setAttribute('aria-label',dark?'تفعيل المظهر الفاتح':'تفعيل المظهر الداكن');b.querySelector('svg').innerHTML=dark?sun:moon});document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#211d24':'#f8f5f9')}
document.querySelectorAll('.theme-toggle').forEach(b=>b.addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;storage.set('wird-theme',next);syncTheme()}));syncTheme();
const normalize=s=>s.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').toLocaleLowerCase('ar').trim();
const search=document.querySelector('#search');
const progress=document.querySelector('#reading-progress');
// Build the catalog with DOM nodes; catalog strings never become executable markup.
const catalog=window.WIRD_BOOKS||[];
const params=new URLSearchParams(location.search);
const requested=params.get('id');
const currentBook=catalog.find(b=>b.id===requested)||(!requested?catalog[0]:null);
const bookAsset=(b,path)=>b.edition?path+'?v='+encodeURIComponent(b.edition):path;
const bookURL=(page,b)=>`${page}.html?id=${encodeURIComponent(b.id)}`;
function populateCard(article,b){article.dataset.category=b.category;article.dataset.search=normalize([b.title,b.author,b.description,b.subject].join(' '));const image=article.querySelector('img');image.src=bookAsset(b,b.cover);image.alt='الغلاف الأصلي لكتاب '+b.title;image.loading='lazy';article.querySelectorAll('a[href="book.html"]').forEach(a=>a.href=bookURL('book',b));article.querySelector('h2 a').textContent=b.title;article.querySelector('.author').textContent=b.author;article.querySelector('.entry-copy>p:not(.author)').textContent=b.description;article.querySelector('.category-label').textContent=(b.category==='personal'?'كتابات شخصية':'كتب قديمة')+' · '+b.subject;const metadata=article.querySelector('.metadata');metadata.replaceChildren(document.createTextNode(b.pages+' صفحة '));for(const value of [b.language,'PDF · '+b.size]){const span=document.createElement('span');span.textContent=value;metadata.append(span)}const read=article.querySelector('.actions a:first-child');read.href=bookURL('reader',b);const download=article.querySelector('[download]');download.href=bookAsset(b,b.file);download.download=b.title+'.pdf'}
const results=document.querySelector('#book-results');
if(results&&catalog.length){const template=results.querySelector('article');results.replaceChildren(...catalog.map(b=>{const node=template.cloneNode(true);populateCard(node,b);return node}));const category=document.querySelector('#category');function catalogFilter(){const q=normalize(search.value);let count=0;results.querySelectorAll('article').forEach(a=>{const show=(category.value==='all'||category.value===a.dataset.category)&&a.dataset.search.includes(q);a.hidden=!show;if(show)count++});results.hidden=count===0;document.querySelector('#empty').hidden=count>0;document.querySelector('#result-count').textContent=count===1?'كتاب واحد متاح للقراءة':count===2?'كتابان متاحان للقراءة':count?`${count} كتب متاحة للقراءة`:'لا توجد نتائج'}search.addEventListener('input',catalogFilter);category.addEventListener('change',catalogFilter);document.querySelector('#reset-search').addEventListener('click',()=>{search.value='';category.value='all';catalogFilter();search.focus()});catalogFilter()}
if(document.body.classList.contains('page-book')){if(!currentBook){document.querySelector('.detail-layout').textContent='لم نجد هذا الكتاب. عُد إلى المكتبة لاختيار كتاب متاح.'}else{const b=currentBook;document.title=b.title+' | وِرد';document.querySelector('.detail-copy h1').textContent=b.title;document.querySelector('.detail-copy .author strong').textContent=b.author;document.querySelector('.description').textContent=b.description;document.querySelector('.category-label').textContent=(b.category==='personal'?'كتابات شخصية':'كتب قديمة')+' · '+b.subject;const image=document.querySelector('.detail-cover img');image.src=bookAsset(b,b.cover);image.alt='الغلاف الأصلي لكتاب '+b.title;const values=[b.pages+' صفحة',b.language,'PDF · '+b.size];document.querySelectorAll('.book-facts dd').forEach((el,i)=>el.textContent=values[i]);document.querySelector('.actions .primary').href=bookURL('reader',b);const dl=document.querySelector('[download]');dl.href=bookAsset(b,b.file);dl.download=b.title+'.pdf';document.querySelector('.book-note p').textContent=b.permission+(b.artworkCredits?' نعرض صفحات النسخة المتاحة وغلافها كما هي.':' نعرض صفحاته وغلافه كما وردت في الملف الأصلي، دون تغيير في النصوص.');if(b.artworkCredits){const a=document.createElement('a');a.href=b.artworkCredits;a.textContent='مصادر اللوحات الفنية';a.className='underlink artwork-credit';a.target='_blank';a.rel='noopener';document.querySelector('.book-note').append(a);}const saved=Number(storage.get('wird-progress-'+b.id));progress.textContent=saved>1&&saved<=b.pages?`وصلت سابقًا إلى الصفحة ${saved}. سيستأنف القارئ من موضعك.`:''}}

// Warm only local HTML and likely reading pages; never prefetch PDF downloads.
(function () {
  const connection=navigator.connection;
  if(connection&&(connection.saveData||/2g/.test(connection.effectiveType||'')))return;
  const prepared=new Set();
  const siteRoot=new URL('.',location.href).pathname;
  function prefetch(href,kind){
    const url=new URL(href,location.href);url.hash='';
    if(url.origin!==location.origin||!url.pathname.startsWith(siteRoot))return;
    if(kind==='document'&&!url.pathname.endsWith('.html'))return;
    if(url.href===location.href||prepared.has(url.href))return;
    prepared.add(url.href);
    const hint=document.createElement('link');hint.rel='prefetch';if(kind==='image')hint.as='image';hint.href=url.href;
    document.head.append(hint);
  }
  function readerImages(url){
    if(!url.pathname.endsWith('/reader.html'))return;
    const id=url.searchParams.get('id');const b=catalog.find(item=>item.id===id)||(!id?catalog[0]:null);
    if(!b?.pageImages)return;
    const first=Math.max(1,Math.min(b.pages,Number(storage.get('wird-progress-'+b.id))||1));
    const base=b.pageImages.screenBase||b.pageImages.base;
    prefetch(bookAsset(b,base+String(first).padStart(2,'0')+'.webp'),'image');
    if(first>1&&first<b.pages&&innerWidth>=1100&&storage.get('wird-spread')!=='single')
      prefetch(bookAsset(b,base+String(first+1).padStart(2,'0')+'.webp'),'image');
  }
  function intent(event){
    const anchor=event.target.closest?.('a[href]');if(!anchor||anchor.hasAttribute('download'))return;
    const url=new URL(anchor.href,location.href);
    if(url.origin!==location.origin)return;
    prefetch(url.href,'document');readerImages(url);
  }
  document.addEventListener('pointerover',intent,{passive:true});
  document.addEventListener('focusin',intent);
  document.addEventListener('touchstart',intent,{passive:true});
  function warm(){
    if(document.visibilityState==='hidden'||document.body.classList.contains('page-reader'))return;
    if(document.body.classList.contains('page-home')){
      prefetch('library.html','document');prefetch('book.html','document');
    }else{
      const links=[...document.querySelectorAll('main a[href]')].filter(a=>!a.hasAttribute('download'));
      links.slice(0,2).forEach(a=>{prefetch(a.href,'document');readerImages(new URL(a.href,location.href))});
    }
  }
  if('requestIdleCallback' in window)window.requestIdleCallback(warm,{timeout:1200});else setTimeout(warm,600);
})();
