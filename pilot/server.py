"""Private, single-process development server for the Connect experiment.
Mirror routes live in RAM. The optional members area uses a private SQLite file. Do not expose this service as a public network.
Start with python3 pilot/server.py from the repository root.
"""
import argparse
from community import Community, Denied, check
import collections
import http.cookies
import json
import os
import re
import secrets
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
GEO = json.loads((ROOT / 'world/lib/locations.json').read_text())
TOPICS = {'paper','home','work','school','social','cost','transit'}
LANGUAGES = {'fr','en','es','de','ar','it','pt','zh','ja','hi','ko','tr','ru'}
SECTORS = {'','tech','education','health','creative','trade','tourism','other'}
TTL = 86400
LOCK = threading.Lock()
COOKIE = '__Host-wm-mirror'

def region(loc):
    return GEO[loc].get('parent',loc)

def matches(a,b):
    if region(a['from'])==region(a['to']):
        return a['from']==b['to'] and a['to']==b['from']
    return (region(a['from'])==region(b['to']) and region(a['to'])==region(b['from'])
            and a['from']!=b['from'])

class Room:
    def __init__(self):
        self.sessions={}
        self.people={}
        self.links={}
        self.blocked=set()
        self.quarantined=set()
        self.windows=collections.defaultdict(list)
        self.reports=collections.deque(maxlen=200)

    def remove(self,token):
        person=self.sessions.pop(token)
        self.people.pop(person,None)
        self.quarantined.discard(person)
        self.blocked={key for key in self.blocked if person not in key}
        self.links={key:v for key,v in self.links.items() if person not in key}
        self.reports=collections.deque((r for r in self.reports if person not in r[1:]),maxlen=200)

    def expire(self,now):
        for token,person in list(self.sessions.items()):
            if self.people[person]['expires']<=now:
                self.remove(token)
        self.windows={k:[t for t in values if t>now-60] for k,values in self.windows.items() if values and values[-1]>now-60}

    def snapshot(self,user):
        if not user:return {'me':None,'matches':[]}
        me=self.people[user]
        cards=[]
        for other,profile in self.people.items():
            pair=tuple(sorted((user,other)))
            if user in self.quarantined or other in self.quarantined:continue
            if user==other or pair in self.blocked or not matches(me,profile):continue
            link=self.links.get(pair)
            state='new'
            payload={}
            if link:
                state='sent' if link['by']==user else 'received'
                if link['accepted']:
                    state='active'
                    payload={'messages':link['messages'],'helped':user in link['thanks'],'thanked':other in link['thanks']}
            cards.append(dict(**profile,state=state,**payload))
        return {'me':me,'matches':cards}

    def run(self,body,token):
        now=int(time.time())
        self.expire(now)
        op=body.get('op')
        user=self.sessions.get(token)
        if op=='read':return self.snapshot(user),None
        key=user or '_create'
        window=self.windows.setdefault(key,[])
        check(len(window)<(45 if user else 25),429)
        window.append(now)
        if op=='join':
            check(not user,409)
            check(len(self.people)<200,429)
            card={k:body.get(k) for k in ('from','to','offer','ask','sector','langs')}
            check(all(type(v) is str for k,v in card.items() if k!='langs'))
            check(card['from'] in GEO and card['to'] in GEO and card['from']!=card['to'])
            check(card['offer'] in TOPICS and card['ask'] in TOPICS and card['sector'] in SECTORS)
            langs=card['langs']
            check(type(langs) is list and 1<=len(langs)<=6 and all(type(x) is str and x in LANGUAGES for x in langs))
            check(len(set(langs))==len(langs) and body.get('consent') is True)
            sid=secrets.token_urlsafe(32)
            user=secrets.token_hex(8)
            self.sessions[sid]=user
            self.people[user]=dict(**card,id=user,expires=now+TTL)
            return self.snapshot(user),sid
        check(user,401)
        if op=='erase':
            self.remove(token)
            return self.snapshot(None),''
        other=body.get('other')
        check(type(other) is str and other!=user and other in self.people,404)
        pair=tuple(sorted((user,other)))
        check(user not in self.quarantined and other not in self.quarantined,404)
        check(pair not in self.blocked and matches(self.people[user],self.people[other]),404)
        link=self.links.get(pair)
        if op in ('block','report'):
            if op=='report':
                self.reports.append((now,user,other))
                # Quarantine on two independent session reports. No transcript retained.
                if len({a for _,a,b in self.reports if b==other})>=2:
                    self.quarantined.add(other)
                    self.links={k:v for k,v in self.links.items() if other not in k}
            self.blocked.add(pair)
            self.links.pop(pair,None)
        elif op=='request':
            check(not link,409)
            self.links[pair]={'by':user,'accepted':False,'messages':[],'thanks':set()}
        elif op=='accept':
            check(link and link['by']==other and not link['accepted'],403)
            link['accepted']=True
        else:
            check(link and link['accepted'],403)
            if op=='send':
                text=body.get('text')
                check(type(text) is str and 0<len(text.strip())<=500 and text.isprintable())
                check(not re.search(r'@|https?:|www\.|(?:\d[ .()+-]*){7}',text,re.I),422)
                check(len(link['messages'])<120,429)
                link['messages'].append({'by':user,'text':text.strip(),'ts':now})
            elif op=='thanks':
                check(any(m['by']==other for m in link['messages']),403)
                link['thanks'].add(user)
            else:
                raise Denied(400)
        return self.snapshot(user),None

ROOM=Room()

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT),**kwargs)

    def log_message(self,*args):
        pass

    def send_head(self):
        path=Path(self.translate_path(self.path)).resolve()
        if (path.parent==ROOT/'world/media/documentary'
                and re.fullmatch(r'[a-z0-9][a-z0-9-]*\.mp4',path.name) and path.is_file()):
            self._send_clip(path)
            return None
        if path.is_dir():path=(path/'index.html').resolve()
        if (not path.is_relative_to(ROOT) or any(p.startswith('.') for p in path.relative_to(ROOT).parts)
                or path.suffix.lower() not in {'.html','.js','.css','.woff2','.woff','.png','.webp','.jpg','.jpeg','.ico','.svg','.webmanifest','.json','.geojson','.rle','.xml','.txt','.pdf'}):
            self.send_error(404)
            return None
        return super().send_head()

    def _send_clip(self,path):
        """Serve the browser's single byte range without buffering the whole film."""
        try:
            stream=path.open('rb')
        except OSError:
            self.send_error(404)
            return
        with stream:
            stat=os.fstat(stream.fileno())
            size=stat.st_size
            start,end=0,size-1
            # Ignore unsupported ranges and validators, returning the full resource.
            requested=self.headers.get('Range','') if self.command=='GET' and 'If-Range' not in self.headers else ''
            span=re.fullmatch(r'bytes=([0-9]{0,20})-([0-9]{0,20})',requested.strip(),re.I)
            partial=span and any(span.groups())
            if partial:
                first,last=span.groups()
                if first:
                    start=int(first)
                    if last:end=min(end,int(last))
                else:
                    start=max(0,size-int(last))
                if start>end:
                    self.send_response(416)
                    self.send_header('Content-Range',f'bytes */{size}')
                    self.send_header('Content-Length','0')
                    self.end_headers()
                    return
            count=end-start+1
            self.send_response(206 if partial else 200)
            self.send_header('Content-Type','video/mp4')
            self.send_header('Accept-Ranges','bytes')
            self.send_header('Last-Modified',self.date_time_string(stat.st_mtime))
            self.send_header('Content-Length',str(count))
            if partial:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
            self.end_headers()
            if self.command=='HEAD':return
            stream.seek(start)
            try:
                while count:
                    block=stream.read(min(count,65536))
                    if not block:break
                    self.wfile.write(block)
                    count-=len(block)
            except (BrokenPipeError,ConnectionResetError):
                pass  # Seeking or closing a film cancels a previous request.

    def list_directory(self,path):
        self.send_error(404)

    def end_headers(self):
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Robots-Tag','noindex')
        super().end_headers()

    def do_POST(self):
        cookie=None
        try:
            area={'/world/api/mirror':'mirror','/world/api/community':'community'}.get(self.path)
            check(area,404)
            name=COOKIE if area=='mirror' else '__Host-wm-member'
            check(self.headers.get_content_type()=='application/json' and self.headers.get('X-Wigg-Request')==area,403)
            check(self.headers.get('Sec-Fetch-Site','same-origin')=='same-origin',403)
            size=int(self.headers.get('Content-Length','0'))
            check(0<size<=4096,413)
            data=json.loads(self.rfile.read(size))
            check(type(data) is dict and type(data.get('op')) is str)
            cookies=http.cookies.SimpleCookie(self.headers.get('Cookie',''))
            session=cookies.get(name)
            token=session.value if session else None
            if area=='mirror':
                with LOCK:response,cookie=ROOM.run(data,token)
            elif self.server.community:
                with self.server.member_lock:
                    response,cookie=self.server.community.run(data,token,self.client_address[0])
            else:
                check(data['op']=='read',503)
                response={'enabled':False}
            status=200
        except (ValueError,TypeError,http.cookies.CookieError,Denied,RecursionError) as err:
            status=getattr(err,'status',400)
            response={'error':status}
        payload=json.dumps(response).encode()
        self.send_response(status)
        self.send_header('Cache-Control','private, no-store')
        self.send_header('Content-Type','application/json; charset=utf-8')
        if cookie is not None:
            self.send_header('Set-Cookie',f'{name}={cookie}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age={TTL if cookie else 0}')
        self.send_header('Content-Length',str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

class Server(ThreadingHTTPServer):
    community=None
    member_lock=threading.Lock()
    def service_actions(self):
        with LOCK:
            ROOM.expire(int(time.time()))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=3000)
    parser.add_argument('--bind',default='127.0.0.1')
    parser.add_argument('--community-db',type=Path)
    args=parser.parse_args()
    server=Server((args.bind,args.port),Handler)
    if args.community_db:server.community=Community(args.community_db)
    server.serve_forever()
