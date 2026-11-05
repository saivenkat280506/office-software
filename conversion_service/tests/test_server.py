"""
Test suite for FastAPI REST Server and Async Job Queue.
"""
import io
import os
import tempfile
import time
import unittest
from fastapi.testclient import TestClient

from conversion_service.server import app
from conversion_service.queue.job_queue import JobQueue, JobStatus


class TestConversionServer(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)

    def test_01_health_endpoint(self):
        """Test /health checks dependencies."""
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "online")
        deps = data["dependencies"]
        self.assertTrue(deps["pandoc"]["installed"])
        self.assertTrue(deps["libreoffice"]["installed"])
        self.assertTrue(deps["tesseract_ocr"]["installed"])

    def test_02_sync_convert_endpoint(self):
        """Test synchronous /convert endpoint returns JSON with docx_base64 and fidelity report."""
        md_bytes = b"# API Test\n\nAutomated endpoint verification."
        files = {"file": ("test.md", io.BytesIO(md_bytes), "text/markdown")}
        
        res = self.client.post("/convert", files=files)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertTrue(data["success"])
        self.assertTrue(len(data["docx_base64"]) > 100)
        rep = data["report"]
        self.assertEqual(rep["source_format"], "markdown")
        self.assertGreaterEqual(rep["fidelity_score"], 80.0)

    def test_03_convert_download_endpoint(self):
        """Test /convert/download returns binary DOCX attachment."""
        html_bytes = b"<h1>Title</h1><p>Paragraph content</p>"
        files = {"file": ("doc.html", io.BytesIO(html_bytes), "text/html")}

        res = self.client.post("/convert/download", files=files)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(
            res.headers["content-type"],
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        )
        self.assertIn("x-fidelity-score", res.headers)
        self.assertGreater(len(res.content), 500)

    def test_04_async_job_lifecycle(self):
        """Test /convert/async enqueue, /jobs/{id} status polling, and /jobs/{id}/download."""
        txt_bytes = b"Asynchronous task queue test document."
        files = {"file": ("async.txt", io.BytesIO(txt_bytes), "text/plain")}

        res = self.client.post("/convert/async", files=files)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        job_id = data["job_id"]
        self.assertTrue(job_id.startswith("job_"))

        # Poll status until completed (max 5 seconds)
        completed = False
        for _ in range(25):
            status_res = self.client.get(f"/jobs/{job_id}")
            self.assertEqual(status_res.status_code, 200)
            status_data = status_res.json()
            if status_data["status"] == "completed":
                completed = True
                self.assertTrue(status_data["success"])
                self.assertIn("report", status_data)
                break
            time.sleep(0.2)

        self.assertTrue(completed, "Async conversion job did not complete in time")

        # Download completed job result
        dl_res = self.client.get(f"/jobs/{job_id}/download")
        self.assertEqual(dl_res.status_code, 200)
        self.assertGreater(len(dl_res.content), 500)


if __name__ == "__main__":
    unittest.main()
