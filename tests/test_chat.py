import json
import os
import threading
import unittest
from http.client import HTTPConnection
from http.server import HTTPServer
from unittest.mock import patch

import httpx2
from api import chat


class AgentTest(unittest.TestCase):
    def setUp(self):
        self.server = HTTPServer(("127.0.0.1", 0), chat.handler)
        thread = threading.Thread(target=self.server.serve_forever, args=(0.01,), daemon=True)
        thread.start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.enterContext(patch.dict(os.environ, GEMINI_API_KEY="test-only"))
        chat.counts.clear()

    def post(self, data, origin=chat.PAGES):
        conn = HTTPConnection(*self.server.server_address, timeout=5)
        self.addCleanup(conn.close)
        conn.request("POST", "/api/chat", json.dumps(data),
                     {"Content-Type": "application/json", "Origin": origin})
        res = conn.getresponse()
        return res.status, res.read()

    def test_sdk_request_and_answer(self):
        def send(client, request, **options):
            payload = json.loads(request.content)
            self.assertEqual(payload["model"], "gemini-3.5-flash-lite")
            self.assertIn("KQL", payload["system_instruction"])
            self.assertFalse(payload["store"])
            self.assertEqual([s["type"] for s in payload["input"]], ["user_input", "model_output", "user_input"])
            self.assertEqual(payload["input"][0]["content"][0]["text"], "triage")
            self.assertEqual(payload["input"][-1]["content"][0]["text"], "Time?")
            return httpx2.Response(200, request=request, json={
                "id": "sample", "status": "completed",
                "steps": [{"type": "model_output", "content": [{"type": "text", "text": "5 minutes."}]}]
            })
        with patch.object(httpx2.Client, "send", send):
            code, body = self.post({"question": "Time?", "history": [{"question": "triage", "answer": "KQL"}]})
        self.assertEqual(code, 200)
        self.assertEqual(json.loads(body), {"answer": "5 minutes."})

    def test_validation(self):
        for data in ({}, [], {"question": " "}, {"question": "x"*501},
                     {"question": "ok", "history": [{}]}):
            self.assertEqual(self.post(data)[0], 400)
        self.assertEqual(self.post({"question": "x"*33000})[0], 413)
        self.assertEqual(self.post({"question": "ok"}, "https://other.invalid")[0], 403)

    def test_missing_secret(self):
        del os.environ["GEMINI_API_KEY"]
        self.assertEqual(self.post({"question": "MCP?"})[0], 503)

    def test_provider_error_is_private(self):
        with patch.object(chat, "ask", side_effect=RuntimeError("test-only")):
            self.assertEqual(self.post({"question": "KQL?"}), (502, b""))

    def test_rate_limit(self):
        with patch.object(chat, "monotonic", return_value=60):
            self.assertTrue(all(chat.allowed("client") for _ in range(8)))
            self.assertFalse(chat.allowed("client"))
        with patch.object(chat, "monotonic", return_value=120):
            self.assertTrue(chat.allowed("client"))
