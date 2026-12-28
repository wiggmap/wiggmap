"""Member-only local pilot. No public sign-up service, mail or production access."""
import argparse
import collections
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import time
from contextlib import closing

ROOT=Path(__file__).resolve().parents[1]
GEO=json.loads((ROOT/'world/lib/locations.json').read_text())
TTL=86400
KINDS={'ask','journal','skill','meet','tip'}
TOPICS={'housing','work','school','transport','culture','care','paper','budget','language'}
LANGUAGES={'en','es','fr','pt','ja','de','it','ar','zh','ko','tr','hi','ru'}
RELATIONS={'here','moving','curious'}
QUESTIONS=TOPICS|{'walk','night','hours'}
CARD_TTL=48*3600
SCHEMA="""
CREATE TABLE IF NOT EXISTS member(
 id INTEGER PRIMARY KEY AUTOINCREMENT, alias TEXT UNIQUE COLLATE NOCASE NOT NULL,
 salt BLOB NOT NULL, verifier BLOB NOT NULL, bio TEXT DEFAULT '', disabled INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS ticket(
 digest BLOB PRIMARY KEY, user INTEGER REFERENCES member ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ticket_expiry ON ticket(expires);
CREATE TABLE IF NOT EXISTS muted(
 user INTEGER REFERENCES member ON DELETE CASCADE, other INTEGER REFERENCES member ON DELETE CASCADE,
 UNIQUE(user,other), CHECK(user<>other));
CREATE TABLE IF NOT EXISTS channel(
 id INTEGER PRIMARY KEY AUTOINCREMENT, user INTEGER REFERENCES member ON DELETE CASCADE,
 other INTEGER REFERENCES member ON DELETE CASCADE, accepted INTEGER DEFAULT 0, place TEXT NOT NULL,
 UNIQUE(user,other),CHECK(user<>other));
CREATE TABLE IF NOT EXISTS note(
 id INTEGER PRIMARY KEY AUTOINCREMENT, author INTEGER REFERENCES member ON DELETE CASCADE,
 place TEXT NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL, stamp INTEGER NOT NULL,
 parent INTEGER REFERENCES note ON DELETE CASCADE, channel INTEGER REFERENCES channel ON DELETE CASCADE,
 hidden INTEGER DEFAULT 0, helpful INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS local ON note(place,channel,parent,id);
CREATE INDEX IF NOT EXISTS replies ON note(parent);
CREATE INDEX IF NOT EXISTS conversations ON note(channel,id);
CREATE TABLE IF NOT EXISTS exchange_note(
 note INTEGER PRIMARY KEY REFERENCES note ON DELETE CASCADE,
 offer TEXT NOT NULL, need TEXT NOT NULL, relation TEXT NOT NULL, language TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS report(
 note INTEGER REFERENCES note ON DELETE CASCADE, by_user INTEGER REFERENCES member ON DELETE CASCADE,
 stamp INTEGER NOT NULL, UNIQUE(note,by_user));
CREATE TABLE IF NOT EXISTS profile_report(
 subject INTEGER REFERENCES member ON DELETE CASCADE, by_user INTEGER REFERENCES member ON DELETE CASCADE,
 stamp INTEGER NOT NULL, UNIQUE(subject,by_user));
CREATE TABLE IF NOT EXISTS postcard(
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER NOT NULL REFERENCES member ON DELETE CASCADE,
 place TEXT NOT NULL, prompts TEXT NOT NULL, expires INTEGER NOT NULL,
 invitation BLOB UNIQUE, answers TEXT, responder INTEGER REFERENCES member ON DELETE CASCADE,
 withdrawal BLOB UNIQUE, flagged INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS mailbox ON postcard(owner,place);
CREATE INDEX IF NOT EXISTS expiry_card ON postcard(expires);
CREATE TABLE IF NOT EXISTS walk(
 id INTEGER PRIMARY KEY AUTOINCREMENT, author INTEGER NOT NULL REFERENCES member ON DELETE CASCADE,
 place TEXT NOT NULL, language TEXT NOT NULL, moments TEXT NOT NULL, invites INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','visible','declined','flagged')),
 UNIQUE(author,place));
CREATE INDEX IF NOT EXISTS walks_by_city ON walk(place,status,id);
PRAGMA user_version=1;
"""

class Denied(Exception):
    def __init__(self,status):
        self.status=status

def check(ok,status=400):
    if not ok:
        raise Denied(status)

def digest(value):
    return hashlib.sha256(value.encode()).digest()

def derive(password,salt):
    return hashlib.scrypt(password.encode(),salt=salt,n=32768,r=8,p=3,maxmem=67108864,dklen=32)

def clean(text,limit=600,empty=False):
    check(type(text) is str and (empty or text.strip()) and len(text)<=limit)
    text=text.strip().replace('\r\n','\n')
    check(all(line.isprintable() for line in text.split('\n')))
    check(not re.search(r'@|https?:|www\.|(?:\d[ .()+-]*){7}',text,re.I),422)
    return text

def connect(path):
    conn=sqlite3.connect(path)
    conn.row_factory=sqlite3.Row
    conn.execute('PRAGMA foreign_keys=ON')
    conn.execute('PRAGMA secure_delete=ON')
    return conn

class Community:
    def __init__(self,path):
        self.path=Path(path).resolve()
        if self.path.is_relative_to(ROOT):
            raise ValueError('Community database must be outside the web root')
        self.path.parent.mkdir(parents=True,mode=0o700,exist_ok=True)
        if self.path.parent.stat().st_mode & 0o077:
            raise ValueError('Use a private directory with mode 0700')
        os.close(os.open(self.path,os.O_CREAT|os.O_RDWR|os.O_NOFOLLOW,0o600))
        self.path.chmod(0o600)
        with closing(connect(self.path)) as conn:
            if conn.execute('PRAGMA user_version').fetchone()[0] not in (0,1):
                raise ValueError('Unsupported schema revision')
            conn.executescript(SCHEMA)
        self.windows=collections.OrderedDict()

    def throttle(self,key,limit,now):
        events=[t for t in self.windows.pop(key,[]) if t>now-60]
        self.windows[key]=events
        if len(self.windows)>4096:self.windows.popitem(last=False)
        check(len(events)<limit,429)
        events.append(now)

    def run(self,body,token,client):
        with closing(connect(self.path)) as conn, conn:
            now=int(time.time())
            # Commit expiry independently, even if a stale link is subsequently rejected.
            with conn:
                conn.execute('DELETE FROM postcard WHERE expires<=?',(now,))
            return self.transact(conn.execute,body,token,client,now)

    def transact(self,q,b,token,client,now):
        op=b['op']
        place=b.get('place')
        check(type(place) is str and place in GEO)
        sid=digest(token or '')
        q('DELETE FROM ticket WHERE expires<=?',(now,))
        member=q('SELECT m.* FROM ticket t JOIN member m ON m.id=t.user WHERE digest=? AND disabled=0',(sid,)).fetchone()
        me=member['id'] if member else None
        # A draft prepared before another tab changes accounts must not be
        # silently posted by the new account.
        if 'actor' in b:
            check(type(b['actor']) is int and me==b['actor'],401)
        cookie=None
        invitation=None
        if op in ('card_view','card_reply','card_withdraw'):
            return self.delivery(q,b,me,client,place,now),None
        if op in ('register','login'):
            check(not me,409)
            name,pw=b.get('alias'),b.get('password')
            check(type(name) is str and re.fullmatch('[a-zA-Z][a-zA-Z0-9_]{2,23}',name) and not re.search(r'\d{7}',name))
            check(type(pw) is str and 12<=len(pw)<=128 and pw.strip())
            self.throttle(('auth',client),10,now)
            row=q('SELECT * FROM member WHERE alias=?',(name,)).fetchone()
            salt=row['salt'] if row else secrets.token_bytes(16)
            value=derive(pw,salt)
            if op=='register':
                check(b.get('consent') is True,403)
                check(not row,409)
                me=q('INSERT INTO member(alias,salt,verifier) VALUES (?,?,?)',(name,salt,value)).lastrowid
            else:
                check(row and not row['disabled'] and hmac.compare_digest(row['verifier'],value),401)
                me=row['id']
            cookie=secrets.token_urlsafe(32)
            q('INSERT INTO ticket VALUES (?,?,?)',(digest(cookie),me,now+TTL))
        elif op!='read':
            check(me,401)
            if op in ('logout','delete'):
                if op=='delete':
                    self.throttle(('delete',client),6,now)
                    pw=b.get('password')
                    check(type(pw) is str and 12<=len(pw)<=128 and hmac.compare_digest(derive(pw,member['salt']),member['verifier']),403)
                    q('DELETE FROM member WHERE id=?',(me,))
                    # The reporter's account may have been the last link to
                    # an isolated DM retained only for moderation.
                    q("""DELETE FROM note WHERE kind='dm' AND channel IS NULL
                         AND NOT EXISTS (SELECT 1 FROM report WHERE report.note=note.id)""")
                else:
                    q('DELETE FROM ticket WHERE digest=?',(sid,))
                return {'enabled':True},''
            self.throttle(('write',me),24,now)
            if op.startswith('walk_'):
                change_walk(q,me,place,b)
            elif op=='card_create':
                check(b.get('consent') is True,403)
                prompts=b.get('prompts')
                check(type(prompts) is list and 1<=len(prompts)<=3)
                check(all(type(k) is str and k in QUESTIONS for k in prompts) and len(set(prompts))==len(prompts))
                check(q('SELECT COUNT(*) FROM postcard WHERE owner=?',(me,)).fetchone()[0]<10,429)
                invitation=secrets.token_urlsafe(32)
                q('INSERT INTO postcard(owner,place,prompts,expires,invitation) VALUES(?,?,?,?,?)',
                  (me,place,json.dumps(prompts),now+CARD_TTL,digest(invitation)))
            elif op in ('card_remove','card_report'):
                card=key(b)
                guard=' WHERE id=? AND owner=? AND place=?'
                values=(card,me,place)
                if op=='card_remove':
                    check(q('DELETE FROM postcard'+guard,values).rowcount,404)
                else:
                    check(q('UPDATE postcard SET flagged=1'+guard+' AND answers IS NOT NULL',values).rowcount,404)
            elif op=='profile':
                q('UPDATE member SET bio=? WHERE id=?',(clean(b.get('bio'),140,True),me))
            elif op=='publish':
                kind=b.get('kind')
                check(type(kind) is str and kind in KINDS)
                note=q('INSERT INTO note(author,place,kind,body,stamp) VALUES(?,?,?,?,?)',(me,place,kind,clean(b.get('text')),now)).lastrowid
                if 'exchange' in b:
                    check(kind=='skill')
                    e=exchange(b['exchange'],posting=True)
                    q('INSERT INTO exchange_note VALUES(?,?,?,?,?)',(note,e['offer'],e['need'],e['relation'],e['language']))
            elif op in ('accept','send','decline'):
                channel=key(b)
                room=q('SELECT * FROM channel WHERE id=? AND ? IN (user,other)',(channel,me)).fetchone()
                check(room,404)
                if op=='accept':
                    check(me==room['other'] and not room['accepted'],403)
                    q('UPDATE channel SET accepted=1 WHERE id=?',(channel,))
                elif op=='decline':
                    q('DELETE FROM channel WHERE id=?',(channel,))
                else:
                    check(room['accepted'],403)
                    check(q('SELECT COUNT(*) FROM note WHERE channel=?',(channel,)).fetchone()[0]<300,429)
                    q("INSERT INTO note(author,place,kind,body,stamp,channel) VALUES(?,?,'dm',?,?,?)",
                      (me,room['place'],clean(b.get('text')),now,channel))
            elif op in ('block','flagProfile','unblock'):
                other=key(b)
                check(other!=me and q('SELECT 1 FROM member WHERE id=?',(other,)).fetchone(),404)
                if op=='unblock':
                    q('DELETE FROM muted WHERE user=? AND other=?',(me,other))
                else:
                    if op=='flagProfile':
                        q('INSERT OR IGNORE INTO profile_report VALUES(?,?,?)',(other,me,now))
                    block(q,me,other)
            else:
                note=key(b)
                row=q('SELECT * FROM note WHERE id=?',(note,)).fetchone()
                check(row,404)
                other=row['author']
                if op=='remove':
                    check(other==me,403)
                    q('DELETE FROM note WHERE id=?',(note,))
                else:
                    check(not row['hidden'] and not blocked(q,me,other),404)
                    if row['channel']:
                        check(op=='report' and q('SELECT 1 FROM channel WHERE id=? AND ? IN (user,other)',(row['channel'],me)).fetchone(),404)
                    else:
                        check(row['place']==place,404)
                    if row['parent']:
                        root=q('SELECT * FROM note WHERE id=? AND hidden=0',(row['parent'],)).fetchone()
                        check(root and not blocked(q,me,root['author']),404)
                    if op=='reply':
                        check(row['parent'] is None)
                        check(q('SELECT COUNT(*) FROM note WHERE parent=?',(note,)).fetchone()[0]<50,429)
                        q("INSERT INTO note(author,place,kind,body,stamp,parent) VALUES(?,?,'reply',?,?,?)",(me,place,clean(b.get('text')),now,note))
                    else:
                        check(me!=other,403)
                        if op=='help':
                            check(row['parent'] and root['author']==me,403)
                            q('UPDATE note SET helpful=1 WHERE id=?',(note,))
                        elif op=='report':
                            q('INSERT OR IGNORE INTO report VALUES(?,?,?)',(note,me,now))
                            if q('SELECT count(*) FROM report WHERE note=?',(note,)).fetchone()[0]>=2:
                                q('UPDATE note SET hidden=1 WHERE id=?',(note,))
                            # Keep a reported DM for review until either participant erases it.
                            block(q,me,other)
                        elif op=='invite':
                            check(not q('SELECT 1 FROM channel WHERE user IN (?,?) AND other IN (?,?)',(me,other,me,other)).fetchone(),409)
                            check(q('SELECT count(*) FROM channel WHERE user=?',(me,)).fetchone()[0]<12,429)
                            q('INSERT INTO channel(user,other,place) VALUES(?,?,?)',(me,other,place))
                        else:raise Denied(400)
        response=snapshot(q,me,place,b.get('before'),b.get('lens','all'),b.get('filter'))
        if me and (b.get('walks') is True or op.startswith('walk_')) and GEO[place].get('parent'):
            response['walks']=walks_for(q,me,place,b.get('walkBefore'))
        if invitation:
            response['invitation']=invitation
        return response,cookie

    def delivery(self,q,b,me,client,place,now):
        # A link only grants access to the selected editorial questions.
        # The independent withdrawal secret only permits deletion.
        self.throttle(('postcard',client),60,now)
        code=b.get('code')
        check(type(code) is str and re.fullmatch('[a-zA-Z0-9_-]{43}',code),404)
        reference=(digest(code),place)
        if b['op']=='card_withdraw':
            check(q('DELETE FROM postcard WHERE withdrawal=? AND place=?',reference).rowcount,404)
            return {'withdrawn':True}
        row=q("""SELECT c.* FROM postcard c JOIN member m ON m.id=c.owner
                 WHERE c.invitation=? AND c.place=? AND c.expires>? AND m.disabled=0""",(*reference,now)).fetchone()
        check(row and row['owner']!=me and not blocked(q,me,row['owner']),404)
        prompts=json.loads(row['prompts'])
        if b['op']=='card_view':
            return {'prompts':prompts,'expires':row['expires']}
        check(b.get('consent') is True,403)
        answers=b.get('answers')
        check(type(answers) is list and len(answers)==len(prompts))
        lines=[clean(line,240,True) for line in answers]
        check(any(lines))
        withdrawal=secrets.token_urlsafe(32)
        check(q("""UPDATE postcard SET answers=?, responder=?, withdrawal=?, invitation=NULL
                   WHERE id=? AND invitation=?""",
                (json.dumps(lines),me,digest(withdrawal),row['id'],reference[0])).rowcount,404)
        return {'withdrawal':withdrawal}

def exchange(e,posting=False):
    check(type(e) is dict)
    if posting:check(e.get('consent') is True,403)
    for key,options in [('offer',TOPICS),('need',TOPICS),('relation',RELATIONS),('language',LANGUAGES)]:
        check(type(e.get(key)) is str and e[key] in options)
    return e

def key(b):
    value=b.get('id')
    check(type(value) is int and 0<value<2**63)
    return value

def blocked(q,a,b):
    return q('SELECT 1 FROM muted WHERE (user=? AND other=?) OR (user=? AND other=?)',(a,b,b,a)).fetchone()

def block(q,a,b):
    q('INSERT OR IGNORE INTO muted VALUES(?,?)',(a,b))
    q("""DELETE FROM postcard WHERE (owner=? AND responder=?)
         OR (owner=? AND responder=?)""",(a,b,b,a))
    # Revoke the conversation immediately. Keep only reported messages for moderation.
    for room in q('SELECT id FROM channel WHERE user IN (?,?) AND other IN (?,?)',(a,b,a,b)).fetchall():
        q("UPDATE note SET channel=NULL,hidden=1 WHERE channel=? AND id IN (SELECT note FROM report)",(room[0],))
        q('DELETE FROM channel WHERE id=?',(room[0],))
def change_walk(q,me,place,b):
    """Only coarse parts of the day and a user-selected city. No media or route points."""
    check(GEO[place].get('parent'))
    op=b['op']
    check(op in ('walk_submit','walk_close','walk_remove','walk_invite','walk_report','walk_block'))
    if op=='walk_submit':
        check(b.get('consent') is True,403)
        story=b.get('story')
        check(type(story) is dict and set(story)=={'language','moments','invites'})
        language=story['language']
        check(language in ('en','fr','es') and type(story['invites']) is bool)
        moments=story['moments']
        check(type(moments) is list and len(moments)==3)
        steps=[]
        for item in moments:
            check(type(item) is dict and set(item)=={'pace','text'})
            check(item['pace'] in ('walk','ride','cycle','pause'))
            text=clean(item['text'],180)
            check(len(text)>=8)
            # Discourage addresses, contact info, times and dates. The
            # moderator must still review every line for identifying clues.
            check(not any(c.isnumeric() for c in text) and not re.search(r'://|[.]\w{2,}\b',text),422)
            steps.append({'pace':item['pace'],'text':text})
        check(not q('SELECT 1 FROM walk WHERE author=? AND place=?',(me,place)).fetchone(),409)
        check(q('SELECT COUNT(*) FROM walk WHERE author=?',(me,)).fetchone()[0]<12,429)
        q('INSERT INTO walk(author,place,language,moments,invites) VALUES(?,?,?,?,?)',
          (me,place,language,json.dumps(steps),story['invites']))
        return
    item=key(b)
    if op=='walk_remove':
        check(q('DELETE FROM walk WHERE id=? AND author=? AND place=?',(item,me,place)).rowcount,404)
        return
    if op=='walk_close':
        check(q('UPDATE walk SET invites=0 WHERE id=? AND author=? AND place=?',(item,me,place)).rowcount,404)
        return
    row=q("""SELECT w.author,w.invites FROM walk w JOIN member m ON m.id=w.author
             WHERE w.id=? AND w.place=? AND w.status='visible' AND m.disabled=0""",(item,place)).fetchone()
    check(row and row['author']!=me and not blocked(q,me,row['author']),404)
    other=row['author']
    if op=='walk_invite':
        check(row['invites'] and b.get('consent') is True,403)
        check(not q('SELECT 1 FROM channel WHERE user IN (?,?) AND other IN (?,?)',(me,other,me,other)).fetchone(),409)
        check(q('SELECT count(*) FROM channel WHERE user=?',(me,)).fetchone()[0]<12,429)
        q('INSERT INTO channel(user,other,place) VALUES(?,?,?)',(me,other,place))
    elif op in ('walk_report','walk_block'):
        if op=='walk_report':
            q("UPDATE walk SET status='flagged' WHERE id=?",(item,))
        block(q,me,other)

def walks_for(q,me,place,before):
    check(before is None or (type(before) is int and 0<before<2**63))
    own=q('SELECT id,language,moments,invites,status FROM walk WHERE author=? AND place=?',(me,place)).fetchone()
    rows=q("""SELECT w.id,w.language,w.moments,w.invites,w.author,m.alias
              FROM walk w JOIN member m ON m.id=w.author
              WHERE w.place=? AND w.status='visible' AND w.author<>? AND m.disabled=0 AND w.id<?
              AND NOT EXISTS (SELECT 1 FROM muted WHERE (user=? AND other=w.author)
                               OR (other=? AND user=w.author)) ORDER BY w.id DESC LIMIT 13""",
           (place,me,before or 2**63-1,me,me)).fetchall()
    def unpack(row):
        return dict(dict(row),moments=json.loads(row['moments']),invites=bool(row['invites']))
    return {'mine':unpack(own) if own else None,'items':[unpack(row) for row in rows[:12]],'more':len(rows)>12}

def snapshot(q,me,place,before,lens='all',filters=None):
    result={'enabled':True}
    if not me:return result
    check(before is None or (type(before) is int and 0<before<2**63))
    result['me']=dict(q('SELECT id,alias,bio FROM member WHERE id=?',(me,)).fetchone())
    result['exchange']=True
    result['cards']=[]
    for row in q("""SELECT id,prompts,expires,flagged,answers FROM postcard
                    WHERE owner=? AND place=? ORDER BY id DESC""",(me,place)):
        card=dict(row)
        card['prompts']=json.loads(card['prompts'])
        card['answers']=json.loads(card['answers']) if card['answers'] and not card['flagged'] else None
        result['cards'].append(card)
    result['muted']=[dict(r) for r in q('SELECT id,alias FROM member JOIN muted ON id=other WHERE user=?',(me,))]
    visible="""SELECT n.id,n.author,n.body,n.kind,n.stamp,n.helpful,m.alias,m.bio
        FROM note n JOIN member m ON m.id=n.author WHERE n.hidden=0 AND m.disabled=0
        AND NOT EXISTS (SELECT 1 FROM muted WHERE (user=? AND other=m.id) OR (other=? AND user=m.id)) """
    check(type(lens) is str and lens in ('all','waiting','journal','exchange','pair','same','mine'))
    extra=''
    args=[me,me,place,before or 2**63-1]
    if lens=='waiting':
        extra="""AND n.kind='ask' AND NOT EXISTS (SELECT 1 FROM note a
                 JOIN member author ON author.id=a.author AND author.disabled=0
                 WHERE a.parent=n.id AND a.helpful=1 AND a.hidden=0
                 AND NOT EXISTS (SELECT 1 FROM muted WHERE (user=? AND other=a.author)
                                  OR (other=? AND user=a.author)))"""
        args.extend([me,me])
    elif lens=='journal':
        extra="AND n.kind='journal'"
    elif lens=='mine':
        extra="AND n.author=?"
        args.append(me)
    elif lens=='exchange':
        extra="AND n.kind='skill'"
    elif lens in ('pair','same'):
        e=exchange(filters)
        if lens=='pair':
            extra="""AND n.author<>? AND EXISTS (SELECT 1 FROM exchange_note x
                     WHERE x.note=n.id AND x.language=? AND x.offer=? AND x.need=?)"""
            args.extend([me,e['language'],e['need'],e['offer']])
        else:
            extra="""AND n.author<>? AND EXISTS (SELECT 1 FROM exchange_note x
                     WHERE x.note=n.id AND x.language=? AND x.need=? AND x.relation=?)"""
            args.extend([me,e['language'],e['need'],e['relation']])
    rows=[dict(r) for r in q(visible+"""AND place=? AND n.parent IS NULL AND n.channel IS NULL AND n.kind!='dm'
            AND n.id<? """+extra+' ORDER BY n.id DESC LIMIT 13',args)]
    result['notes']=rows[:12]
    result['more']=len(rows)>12
    for note in result['notes']:
        pairing=q('SELECT offer,need,language,relation FROM exchange_note WHERE note=?',(note['id'],)).fetchone()
        if pairing:note['exchange']=dict(pairing)
        note['replies']=[dict(r) for r in q(visible+'AND n.parent=? ORDER BY n.id',(me,me,note['id']))]
    result['rooms']=[]
    for row in q("""SELECT c.id,c.accepted,c.user,c.place,m.id peer,m.alias,m.bio FROM channel c
                    JOIN member m ON m.id=CASE WHEN c.user=? THEN c.other ELSE c.user END
                    WHERE ? IN (c.user,c.other) AND m.disabled=0 ORDER BY c.id DESC LIMIT 40""",(me,me)):
        room=dict(row)
        if room['accepted']:
            room['messages']=[dict(r) for r in q(visible+'AND n.channel=? ORDER BY n.id DESC LIMIT 30',(me,me,room['id']))][::-1]
        result['rooms'].append(room)
    return result

def moderate(path,op,item=None):
    """CLI only. No moderation capability in the browser."""
    with closing(connect(path)) as conn, conn:
        q=conn.execute
        q('DELETE FROM postcard WHERE expires<=?',(int(time.time()),))
        have_walks=q("SELECT 1 FROM sqlite_master WHERE type='table' AND name='walk'").fetchone()
        if op=='queue':
            if have_walks:
                for row in q("""SELECT w.id,w.place,w.status,w.language,w.moments,w.author,m.alias
                                FROM walk w JOIN member m ON m.id=w.author
                                WHERE w.status IN ('pending','flagged') AND m.disabled=0 ORDER BY w.id"""):
                    print(json.dumps({'walk':dict(dict(row),moments=json.loads(row['moments']))},ensure_ascii=False))
            for row in q('SELECT id,place,prompts,answers FROM postcard WHERE flagged=1'):
                print(json.dumps({'postcard':dict(row)}))
            for row in q('SELECT n.id,n.author,n.body,n.hidden,count(*) reports FROM report r JOIN note n ON n.id=r.note GROUP BY n.id'):
                print(json.dumps(dict(row)))
            for row in q('SELECT m.id,m.alias,m.bio,count(*) reports FROM profile_report r JOIN member m ON m.id=r.subject GROUP BY m.id'):
                print(json.dumps(dict(row)))
            return
        if not item:raise ValueError('Missing id')
        if op in ('approve-walk','decline-walk'):
            status='visible' if op=='approve-walk' else 'declined'
            changed=q("""UPDATE walk SET status=? WHERE id=? AND author IN (SELECT id FROM member WHERE disabled=0)
                         AND (status IN ('pending','flagged') OR (status='visible' AND ?='declined'))""",
                      (status,item,status)).rowcount
            if not changed:raise ValueError('Walk not eligible for this decision')
        elif op=='discard-card':
            q('DELETE FROM postcard WHERE id=? AND flagged=1',(item,))
        elif op in ('allow','hide'):
            q("UPDATE note SET hidden=? WHERE id=? AND kind!='dm'",(op=='hide',item))
            q('DELETE FROM report WHERE note=?',(item,))
            q("DELETE FROM note WHERE id=? AND kind='dm' AND (channel IS NULL OR ?)",(item,op=='hide'))
        elif op in ('suspend','restore','dismiss'):
            if op!='dismiss':
                q('UPDATE member SET disabled=? WHERE id=?',(op=='suspend',item))
            if op=='suspend':
                q('DELETE FROM ticket WHERE user=?',(item,))
                q('UPDATE note SET hidden=1 WHERE author=?',(item,))
                if have_walks:q("UPDATE walk SET status='flagged' WHERE author=? AND status='visible'",(item,))
                for row in q('SELECT other FROM channel WHERE user=? UNION SELECT user FROM channel WHERE other=?',(item,item)).fetchall():
                    block(q,item,row[0])
            q('DELETE FROM profile_report WHERE subject=?',(item,))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('db',type=Path)
    parser.add_argument('op',choices=['queue','allow','hide','suspend','restore','dismiss','discard-card','approve-walk','decline-walk'])
    parser.add_argument('id',nargs='?',type=int)
    args=parser.parse_args()
    if not args.db.is_file():parser.error('No existing database')
    moderate(args.db,args.op,args.id)
