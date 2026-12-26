// The first picture and the first sentence, before the rest of the site is read.
// Same order as lib/scenes.js; tools/test_feed.py checks that both agree.
(function(){
  var q=new URLSearchParams(location.search),later=document.querySelectorAll('link[data-later]')
  if(q.has('view')&&q.get('view')!=='home'||location.hash.length>1){
    for(var i=0;i<later.length;i++)later[i].href=later[i].dataset.later
    return
  }
  var doors='lisbon mexico-city japan istanbul bali new-york chania bangkok rio-de-janeiro kyoto marseille cairns'.split(' ')
  var lang=q.get('lang')||document.documentElement.lang,ask={
    fr:['Une plan\u00e8te. Mille vies.','Laquelle est la tienne\u00a0?'],
    en:['One planet. A thousand lives.','Which one is yours?'],
    es:['Un planeta. Mil vidas.','\u00bfCu\u00e1l es la tuya?']}
  var words=ask[lang]||ask.en,feed=document.createElement('section'),img=new Image(),h=document.createElement('h1')
  feed.className='feed boot';img.alt='';img.fetchPriority='high'
  var first=doors[Math.floor(Date.now()/864e5)%12]
  img.src=first==='kyoto'?'./media/films/kyoto-'+(innerHeight>innerWidth?'tall':'wide')+'.webp':'./media/cities/'+first+'.webp'
  h.append(words[0],document.createElement('br'),words[1])
  feed.innerHTML='<div class="fc"><div class="fc-picture"></div></div>'
  feed.querySelector('.fc-picture').append(img);feed.firstChild.append(h)
  document.body.dataset.view='home'
  document.getElementById('stage').replaceChildren(feed)
})()
