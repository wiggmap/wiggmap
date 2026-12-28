"""One-process Kyoto invitations. Nothing here is an account or a message.

A caller explicitly creates or joins a walk. Only the last fictional scene
point, viewing direction and receipt time are retained for each participant.
The invitation cannot read the walk. Private keys never go into URLs.
"""
from collections.abc import Callable
from dataclasses import dataclass
import json
import re
import secrets
import threading
import time
from urllib.parse import urlsplit

from community import check, digest

# Mirrored from world/lib/kyoto-plan.js and checked against its exported points.
POINTS = frozenset('''
    start lantern curtain lattice paper cross knot cotton kiln bell tower
    door tea sill shop
    cedar cedar1 cedar2 cedar3 cedar4 cedar5 cedar6
    bridge bridge1 bridge2 bridge3 bridge4 bridge5 bridge6
    garden garden1 garden2 garden3 water water1 water2 water3
    gate gate1 gate2 gate3 gate4 gate5 gate6
    bank bank1 bank2 bank3 bank4 bank5 bank6
'''.split())
FIELDS = {
    'create': {'op', 'at', 'look'},
    'join': {'op', 'invite', 'at', 'look'},
    'step': {'op', 'key', 'at', 'look'},
    'end': {'op', 'key'},
}
IDLE = 90
INVITATION_TTL = 180
MAX_DURATION = 1200
CAPACITY = 64
MAX_BODY = 384


class Bucket:
    """Burst limit with a monotonic refill. Never keyed by a network address."""
    def __init__(self, burst, rate):
        self.capacity = self.available = burst
        self.rate = rate
        self.last = 0

    def take(self, now):
        credit = min(self.capacity, self.available + (now - self.last) * self.rate)
        check(credit >= 1, 429)
        self.available = credit - 1
        self.last = now


@dataclass
class Visitor:
    at: str
    look: int
    seen: float
    limit: Bucket


@dataclass
class Walk:
    started: float
    invitation: bytes | None
    visitors: dict[bytes, Visitor]


class Walks:
    def __init__(self, clock: Callable[[], float] = time.monotonic):
        self.clock = clock
        self.lock = threading.Lock()
        self.closed = False
        self.creations = Bucket(30, .5)
        # Index bearer capabilities by their digests, never their original text.
        self.rooms = {}
        self.guests = {}
        self.invites = {}

    def _remove(self, owner):
        room = self.rooms.pop(owner)
        self.invites.pop(room.invitation, None)
        for visitor in room.visitors:
            self.guests.pop(visitor, None)
        room.visitors.clear()

    def _expire(self, now):
        for owner, room in list(self.rooms.items()):
            lifetime = INVITATION_TTL if room.invitation else MAX_DURATION
            if (now - room.started >= lifetime or
                    any(now - v.seen >= IDLE for v in room.visitors.values())):
                self._remove(owner)

    def expire(self):
        with self.lock:
            self._expire(self.clock())

    def close(self):
        with self.lock:
            self.closed = True
            for owner in list(self.rooms):
                self._remove(owner)

    def run(self, data):
        check(type(data) is dict and type(data.get('op')) is str)
        op = data['op']
        check(op in FIELDS and data.keys() == FIELDS[op])
        if op != 'end':
            at, look = data['at'], data['look']
            check(type(at) is str and at in POINTS)
            check(type(look) is int and 0 <= look < 360)
        if op != 'create':
            credential = data['invite' if op == 'join' else 'key']
            check(type(credential) is str and re.fullmatch(r'[A-Za-z0-9_-]{43}', credential))
            key = digest(credential)

        # The expiry check, invitation consumption and second admission are
        # atomic even when two tabs redeem the same link simultaneously.
        with self.lock:
            now = self.clock()
            check(not self.closed, 404)
            self._expire(now)
            if op == 'create':
                check(len(self.rooms) < CAPACITY, 429)
                self.creations.take(now)
                secret, invitation = secrets.token_urlsafe(32), secrets.token_urlsafe(32)
                owner, ticket = digest(secret), digest(invitation)
                visitor = Visitor(at, look, now, Bucket(8, 4))
                self.rooms[owner] = Walk(now, ticket, {owner: visitor})
                self.invites[ticket] = owner
                return {'key': secret, 'invite': invitation}

            if op == 'join':
                check(key in self.invites, 404)
                owner = self.invites[key]
                room = self.rooms[owner]
                secret = secrets.token_urlsafe(32)
                guest = digest(secret)
                del self.invites[key]
                room.invitation = None
                room.visitors[guest] = Visitor(at, look, now, Bucket(8, 4))
                self.guests[guest] = owner
                return {'key': secret}

            owner = self.guests.get(key, key)
            room = self.rooms.get(owner)
            check(room and key in room.visitors, 404)
            if op == 'end':
                # Revocation must always work, even after excessive polling.
                self._remove(owner)
                return {}

            actor = room.visitors[key]
            actor.limit.take(now)
            actor.at, actor.look, actor.seen = at, look, now
            for partner, peer in room.visitors.items():
                if partner != key:
                    return {'peer': {'at': peer.at, 'look': peer.look, 'age': int(now - peer.seen)}}
            return {'peer': None}


def pinned_origin(value):
    """Optional exact HTTPS origin for a trusted reverse proxy rewriting Host."""
    url = urlsplit(value)
    if (url.scheme != 'https' or not url.hostname or url.username is not None
            or value != 'https://' + url.netloc or not value.isascii()
            or not re.fullmatch(r'[A-Za-z0-9.-]+(?::[0-9]+)?', url.netloc)):
        raise ValueError('Expected an HTTPS origin without a trailing slash')
    if url.port == 0:
        raise ValueError('Invalid port')
    return value


def _unique(pairs):
    result = dict(pairs)
    check(len(result) == len(pairs))
    return result


def read_walk(headers, stream, public_origin=None):
    """Only browser-originating JSON writes. No cookies or forwarded identity."""
    for name in ('Origin', 'Host', 'Content-Type', 'X-Wigg-Request', 'Content-Length'):
        check(len(headers.get_all(name, [])) == 1, 403)
    check(headers.get_all('Sec-Fetch-Site', ['same-origin']) == ['same-origin'], 403)
    check(headers['X-Wigg-Request'] == 'walk' and headers.get_content_type() == 'application/json', 403)
    check('Transfer-Encoding' not in headers and 'Content-Encoding' not in headers)
    host, origin = headers['Host'], headers['Origin']
    local = re.fullmatch(r'(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?', host)
    check((local and origin == 'http://' + host)
          or (public_origin and origin == public_origin)
          or (not public_origin and origin == 'https://' + host), 403)

    check(re.fullmatch(r'[0-9]{1,3}', headers['Content-Length']), 413)
    size = int(headers['Content-Length'])
    check(0 < size <= MAX_BODY, 413)
    body = stream.read(size)
    check(len(body) == size)
    return json.loads(body.decode('utf-8'), object_pairs_hook=_unique)
