"""Paired walk privacy, lifetimes and HTTP tests. No shared server is used."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stderr
from http.client import HTTPConnection
import io
import json
from pathlib import Path
import shutil
import subprocess
import threading
import unittest

from community import Denied
from paired_walk import CAPACITY, IDLE, INVITATION_TTL, MAX_DURATION, POINTS, Walks, pinned_origin
from server import Handler, Server


def create(at='start', look=45):
    return {'op': 'create', 'at': at, 'look': look}


def join(ticket, at='tea', look=100):
    return {'op': 'join', 'invite': ticket, 'at': at, 'look': look}


def step(key, at='water', look=359):
    return {'op': 'step', 'key': key, 'at': at, 'look': look}


def end(key):
    return {'op': 'end', 'key': key}


class Sessions(unittest.TestCase):
    def setUp(self):
        self.now = 0
        self.walks = Walks(lambda: self.now)
        self.run_op = self.walks.run

    def rejected(self, command, status=400):
        with self.assertRaises(Denied) as error:
            self.run_op(command)
        self.assertEqual(error.exception.status, status)

    def empty(self):
        self.assertFalse(self.walks.rooms or self.walks.invites or self.walks.guests)

    @unittest.skipUnless(shutil.which('node'), 'Point parity requires Node')
    def test_exact_catalog(self):
        plan = Path(__file__).resolve().parents[1] / 'world/lib/kyoto-plan.js'
        module = 'import {points} from ' + json.dumps(plan.as_uri())
        ids = subprocess.check_output(['node', '--input-type=module', '-e',
            module + ';console.log(JSON.stringify(points.map(p=>p.id)))'])
        self.assertCountEqual(POINTS, json.loads(ids))
        for point in POINTS:
            self.run_op(end(self.run_op(create(point))['key']))
            self.now += 3

    def test_no_history_no_token_reuse(self):
        ticket = self.run_op(create())
        self.assertEqual(set(ticket), {'key', 'invite'})
        self.assertEqual(self.run_op(step(ticket['key'])), {'peer': None})
        self.rejected(step(ticket['invite']), 404)
        self.rejected(join(ticket['key']), 404)
        self.rejected(end(ticket['invite']), 404)
        self.now += 2.8
        self.rejected(join(ticket['invite'], 'gps'))
        guest = self.run_op(join(ticket['invite']))
        self.assertEqual(set(guest), {'key'})
        self.assertFalse(self.walks.invites)
        self.rejected(join(ticket['invite']), 404)
        values = {ticket['key'], ticket['invite'], guest['key']}
        self.assertEqual(len(values), 3)
        for token in values:
            self.assertRegex(token, r'^[A-Za-z0-9_-]{43}$')
            self.assertNotIn(token, repr(vars(self.walks)))
        self.assertEqual(self.run_op(step(guest['key'], 'bank6', 0)),
                         {'peer': {'at': 'water', 'look': 359, 'age': 2}})
        self.assertEqual(self.run_op(step(ticket['key'], 'knot', 101)),
                         {'peer': {'at': 'bank6', 'look': 0, 'age': 0}})
        self.assertNotIn('water', repr(self.walks.rooms))
        self.assertNotIn('tea', repr(self.walks.rooms))
        self.assertEqual(self.run_op(end(guest['key'])), {})
        self.empty()
        self.rejected(step(ticket['key']), 404)
        self.rejected(step(guest['key']), 404)
        self.rejected(join(ticket['invite']), 404)

    def test_scoped_keys_owner_end_and_shutdown(self):
        a = self.run_op(create())
        b = self.run_op(create())
        guest = self.run_op(join(a['invite']))
        self.assertEqual(self.run_op(step(b['key'])), {'peer': None})
        self.run_op(end(a['key']))
        self.rejected(step(guest['key']), 404)
        self.run_op(end(b['key']))
        self.rejected(join(b['invite']), 404)
        self.empty()
        c = self.run_op(create())
        self.walks.close()
        self.empty()
        self.rejected(step(c['key']), 404)
        self.rejected(create(), 404)

    def test_concurrent_redemption(self):
        owner = self.run_op(create())
        gate = threading.Barrier(8)
        def redeem(_):
            gate.wait(timeout=10)
            try:
                return self.run_op(join(owner['invite']))
            except Denied as exc:
                return exc.status
        with ThreadPoolExecutor(max_workers=8) as pool:
            outcomes = list(pool.map(redeem, range(8)))
        self.assertEqual(outcomes.count(404), 7)
        self.assertEqual(len(self.walks.guests), 1)
        self.assertEqual(len(next(iter(self.walks.rooms.values())).visitors), 2)

    def test_only_points_and_integer_headings(self):
        for command in [None, [], {}, {'op': []}, {'op': 'read'}, {'op': 'delete'},
                        {'op': 'create'}, {'op': 'end', 'key': []},
                        {**create(), 'profile': 'no'}, {**create(), 'x': 1},
                        {**create(), 'lat': 35}, {**create(), 'text': 'hello'},
                        {**create(), 'key': None}, join('!'), step('a'*44), end('A'*42+'=')]:
            self.rejected(command)
        for look in [-1, 360, 12.0, False, True, None, {}, '23', []]:
            self.rejected(create(look=look))
        for point in ['home', 'tower ', 'Kyoto', 'bridge7', 'garden4', 42, False, None, ['tea']]:
            self.rejected(create(point))
        self.empty()
        owner = self.run_op(create())
        self.rejected({**end(owner['key']), 'look': 40})
        self.rejected({**step(owner['key']), 'message': 'hi'})
        self.assertEqual(self.run_op(step(owner['key'])), {'peer': None})

    def test_idle_limit_independent_of_other_party(self):
        owner = self.run_op(create())
        guest = self.run_op(join(owner['invite']))
        self.now = IDLE - 1
        self.run_op(step(owner['key']))
        self.now += 1
        self.rejected(step(guest['key']), 404)
        self.empty()
        waiting = self.run_op(create())
        self.now += IDLE
        self.walks.expire()
        self.empty()
        self.rejected(join(waiting['invite']), 404)

    def test_pending_link_and_absolute_limits(self):
        waiting = self.run_op(create())
        for self.now in range(60, INVITATION_TTL, 60):
            self.run_op(step(waiting['key']))
        self.now = INVITATION_TTL
        self.rejected(join(waiting['invite']), 404)
        self.empty()
        began = self.now
        host = self.run_op(create())
        self.now += 30
        peer = self.run_op(join(host['invite']))
        for self.now in range(began + 60, began + MAX_DURATION, 60):
            for user in host, peer:
                self.run_op(step(user['key']))
        self.now = began + MAX_DURATION
        self.rejected(step(host['key']), 404)
        self.empty()

    def test_throttling_and_revocation(self):
        for _ in range(30):
            self.run_op(end(self.run_op(create())['key']))
        self.rejected(create(), 429)
        self.now += 2
        host = self.run_op(create())
        peer = self.run_op(join(host['invite']))
        for _ in range(8):
            self.run_op(step(host['key']))
        self.rejected(step(host['key']), 429)
        self.run_op(step(peer['key']))
        self.now += .25
        self.run_op(step(host['key']))
        self.rejected(step(host['key']), 429)
        self.run_op(end(host['key']))
        self.empty()

    def test_concurrent_room_cap(self):
        for i in range(CAPACITY):
            self.now = max(0, i - 29)*2
            self.run_op(create())
        self.now += 2
        self.rejected(create(), 429)
        self.assertEqual(len(self.walks.rooms), CAPACITY)
        self.now += IDLE
        self.walks.expire()
        self.empty()


class HTTP(unittest.TestCase):
    path = '/world/api/walk'

    @classmethod
    def setUpClass(cls):
        cls.server = Server(('127.0.0.1', 0), Handler)
        cls.port = cls.server.server_port
        cls.origin = 'http://127.0.0.1:' + str(cls.port)
        cls.worker = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.worker.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.worker.join()

    def request(self, data, expected, headers=None, path=None):
        body = json.dumps(data).encode() if type(data) is dict else data
        hdr = {'Content-Type': 'application/json', 'X-Wigg-Request': 'walk',
               'Sec-Fetch-Site': 'same-origin', 'Origin': self.origin}
        hdr.update(headers or {})
        client = HTTPConnection('127.0.0.1', self.port, timeout=5)
        try:
            client.request('POST', path or self.path, body, hdr)
            result = client.getresponse()
            self.assertEqual(result.status, expected)
            self.assertIsNone(result.getheader('Set-Cookie'))
            self.assertIsNone(result.getheader('Access-Control-Allow-Origin'))
            self.assertIn('no-store', result.getheader('Cache-Control'))
            response = json.loads(result.read())
            if expected != 200:
                self.assertEqual(response, {'error': expected})
            return response
        finally:
            client.close()

    def test_json_without_cookies_or_logs(self):
        messages = io.StringIO()
        with redirect_stderr(messages):
            host = self.request(create(), 200, {'Cookie': '__Host-wm-member=ignored'})
            guest = self.request(join(host['invite']), 200)
            self.assertEqual(self.request(step(host['key']), 200)['peer']['at'], 'tea')
            self.request(join(host['invite']), 404)
            self.request(end(guest['key']), 200)
            self.request(step(host['key']), 404)
        self.assertEqual(messages.getvalue(), '')

    def test_origin_and_transport(self):
        self.request(create(), 404, path=self.path+'?at=tea')
        for bad in [{'Origin': ''}, {'Origin': 'null'}, {'Origin': self.origin+'/path'},
                    {'Origin': 'https://other.invalid'}, {'X-Wigg-Request': 'community'},
                    {'Content-Type': 'text/plain'}, {'Sec-Fetch-Site': 'same-site'},
                    {'Sec-Fetch-Site': 'cross-site'},
                    {'Origin': 'https://other.invalid', 'X-Forwarded-Host': 'other.invalid'}]:
            self.request(create(), 403, bad)
        self.request(b'{}', 400, {'Content-Encoding': 'gzip'})
        self.request(b'x'*385, 413)
        self.request(b'not JSON', 400)
        self.request(b'{"op":"create","at":"tea","at":"bank","look":0}', 400)
        self.request(b'{"op":"create","at":"tea","look":NaN}', 400)
        self.request(b'{"op":"create","at":"tea","look":22.0}', 400)

    def test_exact_proxy_pin(self):
        for value in ('*', 'http://test.invalid', 'https://test.invalid/', 'https://a@b.test',
                      'https://*.test', 'https://test.invalid/path', 'https://test.invalid:99999'):
            with self.assertRaises(ValueError):
                pinned_origin(value)
        self.server.walk_origin = pinned_origin('https://preview.invalid')
        try:
            headers = {'Origin': 'https://preview.invalid'}
            host = self.request(create(), 200, headers)
            self.request(step(host['key']), 403, {'Origin': 'https://else.invalid'})
            self.request(end(host['key']), 200, headers)
        finally:
            self.server.walk_origin = None


if __name__ == '__main__':
    unittest.main()
