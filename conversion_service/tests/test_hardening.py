"""Regression tests: client file names, temp-dir cleanup and upload limits."""
import glob
import io
import os
import tempfile
import unittest

from fastapi.testclient import TestClient

from conversion_service import server
from conversion_service.pipeline import convert_document, release_output, _safe_filename


def work_dirs():
    return set(glob.glob(os.path.join(tempfile.gettempdir(), "conv_pipe_*")))


class TestFilenameSafety(unittest.TestCase):
    def test_safe_filename_strips_directories(self):
        self.assertEqual(_safe_filename("../../etc/passwd.md"), "passwd.md")
        self.assertEqual(_safe_filename("a\\b\\c.md"), "c.md")
        self.assertEqual(_safe_filename(".."), "document")
        self.assertEqual(_safe_filename(""), "document")

    def test_traversal_name_converts_inside_work_dir(self):
        before = work_dirs()
        result = convert_document(b"# Hi\n\nBody text.", filename="../sub/dir/evil.md")
        try:
            self.assertTrue(result.success, result.error_message)
            self.assertTrue(os.path.basename(os.path.dirname(result.docx_path)).startswith("conv_pipe_"))
            self.assertEqual(os.path.basename(result.docx_path), "evil.docx")
        finally:
            release_output(result.docx_path)
        self.assertEqual(work_dirs() - before, set())


class TestTempCleanup(unittest.TestCase):
    def test_only_output_survives_then_release_removes_dir(self):
        result = convert_document(b"# Hi\n\nBody text.", filename="a.md")
        try:
            self.assertEqual(os.listdir(os.path.dirname(result.docx_path)), ["a.docx"])
        finally:
            release_output(result.docx_path)
        self.assertFalse(os.path.exists(result.docx_path))

    def test_failed_conversion_leaves_no_temp_dir(self):
        before = work_dirs()
        result = convert_document(b"", filename="empty.md")
        self.assertFalse(result.success)
        self.assertEqual(work_dirs() - before, set())

    def test_release_output_ignores_foreign_dirs(self):
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "x.docx")
            with open(path, "wb") as f:
                f.write(b"x")
            release_output(path)
            self.assertTrue(os.path.exists(path))


class TestServerLimits(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(server.app)

    def test_oversized_upload_rejected(self):
        original = server.MAX_UPLOAD_BYTES
        server.MAX_UPLOAD_BYTES = 1024
        try:
            for route in ("/convert", "/convert/download", "/convert/async"):
                files = {"file": ("big.md", io.BytesIO(b"a" * 4096), "text/markdown")}
                self.assertEqual(self.client.post(route, files=files).status_code, 413, route)
        finally:
            server.MAX_UPLOAD_BYTES = original

    def test_sync_endpoints_leave_no_temp_dirs(self):
        before = work_dirs()
        for route in ("/convert", "/convert/download"):
            files = {"file": ("../t.md", io.BytesIO(b"# T\n\nbody"), "text/markdown")}
            self.assertEqual(self.client.post(route, files=files).status_code, 200, route)
        self.assertEqual(work_dirs() - before, set())


if __name__ == "__main__":
    unittest.main()


class TestJobQueueCleanup(unittest.TestCase):
    def test_failed_job_releases_its_work_dir(self):
        from unittest import mock
        from conversion_service.models import ConversionResult, FidelityReport
        from conversion_service.pipeline import WORK_DIR_PREFIX
        from conversion_service.queue.job_queue import JobQueue, ConversionJob, JobStatus

        work_dir = tempfile.mkdtemp(prefix=WORK_DIR_PREFIX)
        docx = os.path.join(work_dir, "bad.docx")
        with open(docx, "wb") as f:
            f.write(b"x")
        failing = ConversionResult(
            success=False, docx_path=docx, error_message="validation failed",
            report=FidelityReport(source_format="md", conversion_method="pandoc", fidelity_score=10.0),
        )
        queue = JobQueue(max_concurrent_workers=1)
        queue.jobs["j1"] = ConversionJob(id="j1", filename="bad.md")
        with mock.patch("conversion_service.queue.job_queue.convert_document", return_value=failing):
            queue._run_job_worker("j1", b"# x", "bad.md", None, None)
        self.assertEqual(queue.jobs["j1"].status, JobStatus.FAILED)
        self.assertFalse(os.path.exists(work_dir))
