"""Integration suite. Start pilot/server.py on localhost:3000 first."""
import unittest
from shutil import which
from playwright.sync_api import sync_playwright

BASE='http://localhost:3000/world/?'
class World(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw=sync_playwright().start()
        cls.browser=cls.pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
    def setUp(self):
        self.err=[]
        self.page=self.browser.new_page(reduced_motion='reduce')
        self.page.set_default_timeout(10000)
        self.page.on('pageerror',lambda e:self.err.append(str(e)))
        self.page.on('response',lambda r:self.err.append(r.url+' '+str(r.status)) if r.status>=400 else None)
    def tearDown(self):
        self.page.close()
        self.assertEqual(self.err,[])
    def test_journey(self):
        p=self.page
        for l,w in [('fr',1350),('en',768),('es',390)]:
            p.set_viewport_size(dict(width=w,height=835))
            p.goto(BASE+'lang='+l+'&lite')
            p.wait_for_selector('#planet[data-engine="2d"]')
            p.click('.find')
            p.fill('#search','lisbon')
            p.click('#results [data-open=lisbon]')
            self.assertEqual(p.locator('.city-row button').count(),3)
            p.click('[data-tab=read]')
            self.assertGreater(len(p.inner_text('#excerpt')),60)
            p.click('#dossier .mark')
            p.click('.pair [data-nav=compare]')
            p.fill('#pay','2000')
            p.fill('#food','400')
            p.fill('#rent','1100')
            self.assertIn('500',p.inner_text('#bars'))
            p.check('#gross')
            p.fill('#tax','10')
            self.assertIn('300',p.inner_text('#bars'))
            p.click('[data-adjust=lisbon]')
            p.fill('[data-edit=rent]','1200')
            p.click('#specific button')
            self.assertIn('200',p.inner_text('#bars'))
            self.assertIn('300',p.inner_text('#bars'))
            p.locator('#shock').press('End')
            self.assertIn('440',p.inner_text('#forecast'))
            p.uncheck('#gross')
            p.click('#keep')
            p.click('#journal')
            p.wait_for_selector('#resume')
            p.click('.bookshelf .mark')
            p.click('#resume')
            self.assertEqual(p.locator('#short .tile').count(),2)
            p.click('.page-heading [data-nav=match]')
            p.wait_for_selector('.match')
            p.click('#copy-life')
            self.assertEqual(p.input_value('#budget'),'1500')
            p.fill('#budget','1800')
            p.fill('#max','1500')
            p.select_option('#goal','remote')
            p.click('#permits summary')
            p.select_option('#scope','verified')
            self.assertEqual(p.locator('.match').count(),0)
            p.select_option('#scope','eu')
            self.assertTrue(p.locator('.match').count())
            p.click('#tune')
            p.locator('[data-weight=sea]').press('End')
            p.locator('[data-weight=relief]').press('End')
            p.click('.match:first-child [data-duo]')
            p.click('[data-action=flight]')
            p.wait_for_selector('.journey-line')
            p.click('#pairing')
            p.click('[data-action=parallel-compare]')
            self.assertEqual(p.locator('#short .tile').count(),2)
            self.assertEqual(p.evaluate('document.documentElement.scrollWidth'),w)
            self.assertNotIn('2000',p.url)
            self.assertFalse(p.evaluate("Object.entries(localStorage).some(([k,v])=>v.includes('2000'))"))
    def test_projection_and_layers(self):
        p=self.page
        p.goto(BASE+'lang=fr')
        p.wait_for_selector('#planet[data-engine="3d"]')
        err=p.evaluate("""async()=>{
          const {unproject,project,wrap}=await import('./lib/planet.js')
          let error=0
          for(let lat=-80;lat<=80;lat+=10)for(let lon=-180;lon<=180;lon+=10){
            const [x,y,z]=project({lat,lon},29,171)
            if(z<.01)continue
            const inv=unproject(x,y,29,171)
            error=Math.max(error,Math.abs(wrap(inv.lon-lon)),Math.abs(inv.lat-lat))
          }
          return error
        }""")
        self.assertLess(err,0.00001)
        p.click('#tools [data-action=layers]')
        p.check('#borders')
        p.click('[data-layer=wage]')
        p.wait_for_selector('.spectrum')
        p.click('.mapbar [data-action=layers]')
        p.check('#sunlight')
        p.click('[data-action=close]')
        p.locator('#time').press('ArrowRight')
        self.assertEqual(p.input_value('#time'),'10')
        p.click('[data-action=plus]')
        p.click('[data-action=reset]')
        p.focus('#planet')
        p.keyboard.press('ArrowDown')
        p.keyboard.press('ArrowUp')
        p.keyboard.press('Enter')
        p.wait_for_selector('#dossier')
        self.assertIn('id=japan',p.url)
        p.goto(BASE+'lang=fr&view=place&id=france&lite')
        p.click('[data-tab=cost]')
        p.locator('.stat summary').first.click()
        self.assertIn('2,800',p.locator('.stat').first.inner_text())
        p.click('[data-tab=read]')
        p.wait_for_selector('#excerpt p')
        p.click('[data-action=lang]')
        p.click('[data-lang=es]')
        p.wait_for_selector('html[lang=es] #dossier')
        self.assertEqual(p.inner_text('h1'),'Francia')
    def test_sun_and_time(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=parallel&id=lisbon&to=kyoto')
        p.wait_for_selector('#scrub')
        p.fill('#date','2030-01-03')
        p.locator('#scrub').press('Home')
        self.assertEqual(p.locator('.hh').all_inner_texts(),['00:00','09:00'])
        p.fill('#date','2030-07-03')
        self.assertEqual(p.locator('.hh').all_inner_texts(),['01:00','09:00'])
        p.click('#nextSlot')
        with p.expect_download() as save:
            p.click('#calendar')
        text=save.value.path().read_text()
        self.assertIn('DTSTART:20300703T070000Z',text)
        self.assertIn('DTEND:20300703T071500Z',text)
        self.assertNotIn('ATTENDEE',text)
        check=p.evaluate("""async()=>{
            const {sundays}=await import('./lib/compass.js')
            const {clock}=await import('./lib/catalog.js')
            return ['Europe/Paris','America/Vancouver','Australia/Sydney','Asia/Tokyo','Pacific/Auckland','Pacific/Kiritimati'].every(zone=>
            sundays(zone,18).every(time=>clock(zone,time)==='18:00'&&new Intl.DateTimeFormat('en',{weekday:'short',timeZone:zone}).format(time)==='Sun'))
        }""")
        self.assertTrue(check)
    def test_daily_and_passport(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=game&challenge=five&lite')
        p.wait_for_selector('[data-choice]')
        p.click('[data-mode=signal]')
        p.wait_for_selector('#attempt')
        key=p.evaluate("""async()=>{
          const {cities}=await import('./lib/catalog.js')
          return cities.find(p=>p.photo===document.querySelector('.clue img').getAttribute('src')).id
        }""")
        p.click('#attempt')
        p.fill('#search',key)
        p.click('#results [data-open="'+key+'"]')
        p.wait_for_selector('#another')
        p.reload()
        p.wait_for_selector('#another')
        p.click('#duel')
        for _ in range(5):
            p.click('[data-choice="0"]')
            p.wait_for_selector('#comparePair')
            p.click('#more')
        p.wait_for_selector('.play-finish')
        p.click('#journal')
        p.wait_for_selector('#trails')
        self.assertEqual(p.locator('#trails [data-open]').count(),5)
        p.wait_for_selector('.stamp')
        self.assertIn(key,p.locator('.stamp').evaluate_all("nodes=>nodes.map(el=>el.dataset.open)"))
    def test_stories_and_work(self):
        p=self.page
        p.goto(BASE+'lang=fr&lite')
        p.click('[data-action=menu]')
        p.click('.page-menu [data-nav=stories]')
        p.wait_for_selector('.story-frame')
        self.assertEqual(p.locator('[data-story]').count(),76)
        p.fill('#word','Bairro Alto')
        p.click('[data-story=lisbon]')
        self.assertIn('Lisbonne',p.inner_text('.plate'))
        p.click('[data-action=next-story]')
        self.assertNotIn('Lisbonne',p.inner_text('.plate'))
        p.click('[data-action=prev-story]')
        p.click('[data-action=menu]')
        p.click('.page-menu [data-nav=work]')
        p.wait_for_selector('[data-work]')
        self.assertEqual(p.locator('[data-work]').count(),160)
        self.assertIn('Portugal',p.inner_text('#work-feature'))
        p.fill('#sector','robotique')
        p.wait_for_selector('[data-work=japan]')
        self.assertEqual(p.locator('[data-work]').count(),1)
        p.click('#add-lead')
        p.fill('#profession','Testlocal123')
        with p.expect_download() as save:
            p.click('#export')
        text=save.value.path().read_text()
        self.assertIn('Testlocal123',text)
        self.assertIn('Japon',text)
        self.assertFalse(p.evaluate("JSON.stringify(localStorage).includes('Testlocal123')"))
        p.click('#work-connect')
        p.wait_for_selector('#join')
        self.assertEqual(p.input_value('select[name=ask]'),'work')
        self.assertNotIn('Testlocal123',p.content())
        p.go_back()
        p.fill('#sector','robotique')
        p.click('#apply-work')
        p.wait_for_selector('#industry:checked')
        self.assertEqual(p.input_value('#profession'),'robotique')
        self.assertGreater(p.locator('.match').count(),0)
        self.assertTrue(all('Japon' in s for s in p.locator('.match').all_inner_texts()))
        p.uncheck('#industry')
        p.click('#further')
        self.assertEqual(p.locator('.match').count(),16)
        p.goto(BASE+'lang=es&view=place&id=turkey&lite')
        p.wait_for_selector('#dossier')
        self.assertEqual(p.inner_text('h1'),'Turquía')

    def test_map_and_reading(self):
        p=self.page
        for l,w in [('fr',1366),('en',768),('es',360)]:
            p.set_viewport_size(dict(width=w,height=820))
            p.goto(BASE+'lang='+l+'&lite&view=place&id=lisbon')
            p.click('[data-action=map-in]')
            p.click('[data-action=map-out]')
            p.click('[data-action=local-layers]')
            p.uncheck('[data-show=relief]')
            self.assertTrue(p.query_selector('.landing.no-relief'))
            p.click('[data-action=local-layers]')
            p.click('[data-action=slice]')
            p.locator('.profile-cut input').press('Home')
            self.assertIn('-40 km',p.inner_text('.profile-cut output'))
            p.click('[data-action=slice]')
            p.click('[data-month="6"]')
            self.assertIn('/30',p.inner_text('.therm output'))
            p.click('#facts [data-read=lisbon]')
            p.wait_for_selector('#chapter')
            self.assertIn('Bairro Alto',p.inner_text('#chapter'))
            self.assertGreater(len(p.inner_text('#chapter')),7000)
            p.click('#magnify')
            self.assertGreater(p.locator('#chapter.highlight mark').count(),10)
            p.click('#contents')
            p.locator('[data-chapter]').first.click()
            p.click('#figures')
            p.click('.reader [data-nav=community]')
            p.wait_for_selector('.local-cover')
            self.assertIn('id=lisbon',p.url)
            p.goto(BASE+'lang='+l+'&view=archive')
            p.wait_for_selector('.shelf button')
            self.assertEqual(p.locator('.shelf button').count(),105)
            p.click('[data-read="1966-japon"]')
            p.wait_for_selector('#chapter')
            self.assertGreater(len(p.inner_text('#chapter')),5000)
            self.assertEqual(p.evaluate('document.documentElement.scrollWidth'),w)
            self.assertNotIn('/chronicles/',p.url)
    def test_math(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=compare')
        p.wait_for_selector('#pay')
        calc=p.evaluate("""async()=>{
          const {plan,budget}=await import('./lib/plan.js')
          const {db}=await import('./lib/catalog.js')
          const {latest}=await import('./lib/facts.js')
          const base={...plan,pay:3000,rent:975,gross:true,tax:20,otherIncome:400,food:260,travel:60,fun:125,health:120,bills:90,care:310,other:60,move:1000,cash:2000,saving:400,months:24,shock:10}
          const r=budget(db.lisbon,base)
          const b=budget(db.lisbon,{...base,index:true,changes:{lisbon:{travel:0}}})
          const ratio=latest(db.lisbon,'food')/latest(db.paris,'food')
          return [r.net,r.total,r.left,r.stress,r.margin,r.end,r.ceiling,r.gap,r.breakEven,r.empty.length,b.values.travel,b.values.food===Math.round(260*ratio*100)/100,
            budget(db.kyoto,{...base,index:true}).missing.length,budget(db.paris,{...base,tax:''}).ready,budget(db.paris,{...base,rent:''}).ready]
        }""")
        self.assertEqual(calc,[2800,2000,800,600,200,15400,1156.81,0,2,0,0,True,3,False,False])
        p.goto(BASE+'lang=fr&view=match')
        p.wait_for_selector('.match')
        p.select_option('#goal','study')
        p.click('#tune')
        self.assertEqual(p.input_value('[data-weight=school]'),'4')
        p.click('#sundays summary')
        p.check('#every')
        p.locator('.match').first.locator('summary').click()
        p.click('#life')
        self.assertTrue(p.query_selector('#pay'))
    def test_daily_route(self):
        p=self.page
        versions=[]
        for lang in ['fr','en','es']:
            p.goto(BASE+'view=game&challenge=five&lite&lang='+lang)
            p.wait_for_selector('[data-choice]')
            out=p.evaluate("""async()=>{
              const {itinerary}=await import('./lib/game.js')
              const trips=Array.from({length:31},(_,i)=>itinerary('2027-01-'+(i+1)))
              return trips.map(t=>t.map(s=>s.pair.map(p=>p.id)))
            }""")
            self.assertTrue(all(len({c for pair in trail for c in pair})==10 for trail in out))
            versions.append(out)
        self.assertEqual(versions[0],versions[1])
        self.assertEqual(versions[1],versions[2])

    def test_plan_file(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=compare&id=lisbon&to=kyoto')
        p.fill('#pay','3179')
        p.fill('#rent','1100')
        p.fill('#saving','300')
        p.click('[data-adjust=kyoto]')
        p.fill('[data-edit=rent]','900')
        p.click('#specific button')
        p.click('#casebook')
        with p.expect_download() as save:p.click('#backup')
        text=save.value.path().read_text()
        self.assertIn('3179',text)
        self.assertNotIn('3179',p.url)
        self.assertNotIn('3179',p.evaluate('JSON.stringify(localStorage)'))
        p.goto(BASE+'lang=en&view=compare')
        p.click('#casebook')
        def upload(t):
            p.set_input_files('#reload',dict(name='project.json',mimeType='application/json',buffer=t.encode()))
            p.wait_for_selector('#preview-file:not(:empty)')
        upload(text.replace('3179','-1'))
        self.assertTrue(p.is_disabled('#restore'))
        upload(text)
        p.click('#restore')
        self.assertEqual(p.input_value('#pay'),'3179')
        self.assertEqual(p.locator('#short .tile').count(),2)
        self.assertIn('2,279',p.inner_text('#bars'))
        p.click('#keep')
        p.click('#journal')
        p.click('#next-steps details:first-of-type summary')
        p.check('[data-task="0"][data-place="lisbon"]')
        p.reload()
        p.wait_for_selector('#steps-lisbon')
        self.assertEqual(p.inner_text('#steps-lisbon'),'1/5')
        self.assertNotIn('3179',p.evaluate('JSON.stringify(localStorage)'))
        p.click('#clear-short')
        self.assertNotIn('lisbon',p.evaluate('JSON.stringify(localStorage)'))
    def test_map_center(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=globe&id=france&lite')
        p.wait_for_selector('#planet[data-engine]')
        p.click('[data-action=plus]')
        p.click('[data-action=plus]')
        p.click('#approach')
        p.wait_for_selector('.geo-scene')
        self.assertIn('id=france',p.url)
        p.click('[data-action=map-in]')
        old=p.get_attribute('.geo-vector','style')
        p.locator('.geo-scene').press('ArrowDown')
        self.assertNotEqual(old,p.get_attribute('.geo-vector','style'))
        p.click('[data-action=local-reset]')
        self.assertTrue(p.is_disabled('[data-action=map-out]'))

    def test_climate_cycle(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=seasons&m=6&temp=20&lite')
        p.wait_for_selector('#year-months')
        result=p.evaluate("""async()=>{
          const {annualRoute,solveCycle}=await import('./lib/seasons.js')
          const {distance}=await import('./lib/planet.js')
          const {climate}=await import('./lib/facts.js')
          // Exhaustively enumerate small directed cases, including closures and ties.
          for(let seed=1;seed<90;seed++){
            const km=Array.from({length:6},(_,i)=>Array.from({length:6},(_,j)=>i===j?0:(i*17+j*31+seed*3)%23))
            const layers=Array.from({length:5},(_,i)=>Array.from({length:1+(i+seed)%3},(_,j)=>({index:(3*i+seed+j)%6,gap:(seed+i+j)%11})))
            const costs=layers.reduce((a,l)=>a.flatMap(v=>l.map(r=>[...v,r])),[[]]).map(rows=>rows.reduce((sum,r,i)=>sum+r.gap+100000*km[r.index][rows[(i+1)%5].index],0))
            const route=solveCycle(layers,km)
            const actual=route.order.reduce((sum,r,i)=>sum+r.gap+100000*km[r.index][route.order[(i+1)%5].index],0)
            if(Math.min(...costs)!==actual||Math.floor(actual/100000)!==route.km)return 'error '+seed
          }
          for(let temp=-5;temp<=32;temp++){
            const strict=annualRoute({temp,band:1,precise:true})
            let prev=Infinity
            for(const band of [1,2,4]){
              const r=annualRoute({temp,band})
              if(r.km>prev||r.km>strict.km||r.error<strict.error-1e-8||r.order.length!==12)return 'order '+temp
              const d=r.order.reduce((sum,x,i)=>sum+distance(x.p,r.order[(i+1)%12].p),0)
              if(d!==r.km||!r.order.every((x,i)=>x.value===climate(x.p).months[i]))return 'distance'
              prev=r.km
            }
          }
          const r=annualRoute({temp:20,band:2})
          return [r.count,r.km,r.inRange,r.order.map(v=>v.p.id)]
        }""")
        self.assertEqual(result[:3],[68,13807,12])
        self.assertEqual(p.get_attribute('#weather-post [data-open]','data-open'),result[3][6])
        p.click('#future-month')
        self.assertIn('m=7',p.url)
        p.click('#fixed')
        p.fill('#search','lisbon')
        p.click('#results [data-open=lisbon]')
        p.locator('#degrees').press('Home')
        p.wait_for_url('**/*temp=-5*')
        self.assertTrue(p.query_selector('[data-period="7"].outside'))
        self.assertEqual(p.get_attribute('#weather-post [data-open]','data-open'),'lisbon')
        p.select_option('#pace','exact')
        p.click('#season-info')
        self.assertIn('NOAA',p.inner_text('#modal'))
        p.keyboard.press('Escape')
        p.click('#save-season')
        p.click('#journal')
        p.click('a[href*="view=seasons"]')
        p.wait_for_selector('#weather-post [data-open=lisbon]')
        self.assertEqual(p.input_value('#degrees'),'-5')
        self.assertEqual(p.input_value('#pace'),'exact')
        p.click('#season-talk')
        p.wait_for_selector('.local-cover')
        self.assertIn('id=lisbon',p.url)
        self.assertNotIn('temp=',p.url)
    def test_two_bases(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=seasons&m=6&temp=20&lite')
        p.wait_for_selector('#year-months')
        status=p.evaluate("""async()=>{
          const {annualRoute,solveSeasons}=await import('./lib/seasons.js')
          // Independent oracle. One city for January and optionally one
          // uninterrupted block elsewhere, including a December departure.
          for(let seed=1;seed<=96;seed++){
            const km=Array.from({length:5},(_,i)=>Array.from({length:5},(_,j)=>i===j?0:((17*i+31*j+seed)%100)+1))
            const rows=Array.from({length:12},(_,m)=>km.map((_,i)=>({index:i,gap:(seed*i+13*m+seed)%44,inside:(seed+11*m+7*i)%5<3})))
            const pin=seed%6-1,start=(seed*5)%12,limit=(seed*13)%191
            const score=path=>{
              if(pin!==-1&&path[start]!==pin)return Infinity
              const distance=path.reduce((sum,id,m)=>sum+km[id][path[(m+1)%12]],0)
              if(distance>limit)return Infinity
              return path.reduce((total,id,m)=>total+(rows[m][id].inside?0:1e6)+rows[m][id].gap*1000,distance)
            }
            let best=Infinity
            for(let a=0;a<5;a++){
              best=Math.min(best,score(Array(12).fill(a)))
              for(let b=0;b<5;b++)for(let m=1;m<=9;m++)for(let len=3;len<=9&&m+len<=12;len++){
                best=Math.min(best,score(Array(12).fill(a).fill(b,m,m+len)))
              }
            }
            const r=solveSeasons(rows,km,pin,start,limit)
            if(score(r.order.map(x=>x.index))!==best||r.km!==best%1000)return ['incorrect split',seed]
          }
          for(let temp=-5;temp<=32;temp++)for(const band of [1,2,4]){
            let feasible=-1
            for(const limit of [0,5000,Infinity]){
              const r=annualRoute({temp,band,pair:true,limit})
              const ids=r.order.map(x=>x.p.id)
              const moves=ids.filter((v,i)=>ids[(i+1)%12]!==v).length
              if(r.inRange<feasible||r.km>limit||moves>2||ids.some(id=>ids.filter(k=>k===id).length<3))return [temp,band,limit]
              feasible=r.inRange
            }
          }
          return 'ok'
        }""")
        self.assertEqual(status,'ok')
        p.click('#try-pair')
        self.assertEqual(p.input_value('#pace'),'pair')
        self.assertIn('Melbourne',p.inner_text('#change-year'))
        p.fill('#km-limit','5000')
        self.assertIn('8/12',p.inner_text('#stats-year'))
        self.assertIn('Buenos Aires',p.inner_text('#change-year'))
        self.assertIn('São Paulo',p.inner_text('#change-year'))
        self.assertIn('3350',p.inner_text('#stats-year').replace('\u202f',''))
        p.click('#try-pair')
        self.assertEqual(p.locator('.base-run .base-0').count(),6)
        p.fill('#pay','2700')
        p.fill('#rent','1100')
        p.fill('#food','300')
        p.fill('#saving','950')
        p.click('#between .base-1[data-base]')
        p.fill('[data-edit=rent]','900')
        p.click('#specific button.cta')
        p.fill('#transfer','1800.50')
        # 6 * 1300 + 6 * 1500 - 1800.50, relative to 12 * 1300.
        def amounts():
            return [x.replace('\u202f','').replace('\xa0','').replace('€','').replace(',','.') for x in p.locator('#annual-results b').all_inner_texts()]
        self.assertEqual(amounts(),['14999.5','-600.5','5400'])
        self.assertIn('partiel',p.inner_text('#annual-results'))
        p.eval_on_selector('#shock',"el=>{el.value=10;el.dispatchEvent(new Event('input'))}")
        self.assertEqual(amounts(),['13439.5','-480.5','3840'])
        p.fill('#transfer','')
        self.assertEqual(amounts(),['15240','3840'])
        self.assertNotIn('2700',p.url)
        self.assertNotIn('1800',p.evaluate('JSON.stringify(localStorage)'))
        p.click('#back-year')
        self.assertEqual(p.input_value('#km-limit'),'5000')
        p.fill('#km-limit','0')
        self.assertIn('1 ville',p.inner_text('#stats-year'))
        p.click('#fixed')
        p.fill('#search','lisbon')
        p.click('#results [data-open=lisbon]')
        self.assertEqual(p.locator('#year-months span').all_inner_texts(),['Lisbonne']*12)
        p.click('#unlimited')
        self.assertEqual(p.locator('[data-period="6"] span').inner_text(),'Lisbonne')
        p.click('#season-talk')
        self.assertNotIn('limit=',p.url)

    def test_from_climate(self):
        p=self.page
        for lang,w in [('fr',1366),('en',768),('es',360)]:
            p.set_viewport_size(dict(width=w,height=810))
            p.goto(BASE+'lang='+lang+'&view=place&id=lisbon&lite')
            p.click('[data-month="6"]')
            p.click('[data-season=lisbon]')
            self.assertEqual(p.get_attribute('#weather-post [data-open]','data-open'),'lisbon')
            self.assertEqual(p.get_attribute('[data-period="6"]','aria-pressed'),'true')
            p.click('[data-band="1"]')
            p.click('#fixed')
            p.click('[data-period="4"]')
            self.assertEqual(p.evaluate('document.documentElement.scrollWidth'),w)
            p.click('#season-money')
            p.wait_for_selector('#bars')
            self.assertNotIn('start=',p.url)

    def test_inputs(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=compare')
        p.wait_for_selector('#pay')
        blocked=p.evaluate("""async()=>{
            const {number,db,countries,loadLegacy}=await import('./lib/catalog.js')
            await loadLegacy()
            return [number(db.france,'salary'),number(db.sudan,'rent'),number(db.vatican,'rent'),number(db.lisbon,'rent'),countries.filter(c=>c.review.avg_salary).length]
        }""")
        self.assertEqual(blocked,[None,None,None,1100,144])
        p.click('#add')
        p.fill('#search','<img onerror=alert()>')
        self.assertEqual(p.locator('#results img').count(),0)
        p.keyboard.press('Escape')
        p.click('#add')
        p.click('#results button')
        self.assertEqual(p.locator('#short .tile').count(),4)
        p.click('#short .tile:first-child .mark-remove')
        self.assertEqual(p.locator('#short .tile').count(),3)
        p.select_option('#measure','pop')
        self.assertEqual(p.locator('.rank').count(),158)

if __name__=='__main__':unittest.main()
