// Optional Atlas journey on the existing localized globe.
function mountAtlasDock(lang){
 const dock=document.createElement('aside')
 dock.id='atlasDock'
 const labels={
  fr:['Explorer','Retour à l’atlas','Version légère'],
  en:['Explore','Back to atlas','Light version'],
  es:['Explorar','Volver al atlas','Versión ligera']
 }[lang]
 const base='/atlas.html?lang='+lang
 const photo=document.createElement('img')
 photo.alt=''
 const enter=document.createElement('a'), social=document.createElement('a'), back=document.createElement('a')
 social.textContent='Connect →'
 back.href=base;back.textContent=labels[1]
 enter.setAttribute('aria-live','polite')
 dock.append(back)
 document.body.append(dock)
 function select(slug){
  if(!Object.hasOwn(COUNTRIES_DB,slug))return
  const path=base+'&country='+encodeURIComponent(slug)
  photo.src='/assets/hero-'+slug+'.webp'
  enter.textContent=labels[0]+' · '+getCountryName(slug)+' →'
  enter.href=path+'&view=country'
  social.href=path+'&view=connect'
  back.href=path
  dock.replaceChildren(photo,enter,social,back)
 }
 return {select, fallback(){
  if(initialFocusSlug && COUNTRIES_DB)select(initialFocusSlug)
  back.textContent=labels[2]+' →'
 }}
}
