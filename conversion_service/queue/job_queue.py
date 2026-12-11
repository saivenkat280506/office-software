"""
Asynchronous Job Queue for document conversion tasks.
Handles queueing, concurrent worker execution, job status querying, and cancellation.
"""
import asyncio
from concurrent.futures import ThreadPoolExecutor
from enum import Enum
import time
import uuid
from typing import Dict, Optional, Callable
from dataclasses import dataclass, field

from ..models import ConversionResult, ConversionOptions
from ..pipeline import convert_document, release_output


class JobStatus(str, Enum):
    QUEUED = "queued"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


@dataclass
class ConversionJob:
    id: str
    filename: str
    status: JobStatus = JobStatus.QUEUED
    progress: int = 0
    created_at: float = field(default_factory=time.time)
    started_at: Optional[float] = None
    completed_at: Optional[float] = None
    result: Optional[ConversionResult] = None
    error: Optional[str] = None
    output_path: Optional[str] = None


class JobQueue:
    """
    In-memory async job queue with thread pool execution.
    """

    def __init__(self, max_concurrent_workers: int = 4):
        self.max_workers = max_concurrent_workers
        self.jobs: Dict[str, ConversionJob] = {}
        self.executor = ThreadPoolExecutor(max_workers=max_concurrent_workers)

    def submit_job(
        self,
        file_bytes: bytes,
        filename: str,
        options: Optional[ConversionOptions] = None,
        output_docx_path: Optional[str] = None
    ) -> str:
        """
        Submits a conversion task to the queue and returns job_id.
        """
        job_id = f"job_{uuid.uuid4().hex[:12]}"
        job = ConversionJob(
            id=job_id,
            filename=filename,
            status=JobStatus.QUEUED,
            progress=0,
            output_path=output_docx_path
        )
        self.jobs[job_id] = job

        # Dispatch execution via background thread pool worker
        self.executor.submit(self._run_job_worker, job_id, file_bytes, filename, options, output_docx_path)
        return job_id

    def _run_job_worker(
        self,
        job_id: str,
        file_bytes: bytes,
        filename: str,
        options: Optional[ConversionOptions],
        output_docx_path: Optional[str]
    ):
        job = self.jobs.get(job_id)
        if not job or job.status == JobStatus.CANCELLED:
            return

        job.status = JobStatus.PROCESSING
        job.started_at = time.time()
        job.progress = 25

        try:
            result = convert_document(
                input_source=file_bytes,
                filename=filename,
                output_docx_path=output_docx_path,
                options=options
            )

            job.progress = 100
            job.completed_at = time.time()
            job.result = result

            if result.success:
                job.status = JobStatus.COMPLETED
                job.output_path = result.docx_path
            else:
                job.status = JobStatus.FAILED
                job.error = result.error_message or "Conversion failed"
                # A failed job can never be downloaded, so drop the work dir the
                # pipeline kept for its (invalid) output instead of leaking it.
                release_output(result.docx_path)

        except Exception as e:
            job.status = JobStatus.FAILED
            job.error = str(e)
            job.completed_at = time.time()

    def get_job(self, job_id: str) -> Optional[ConversionJob]:
        return self.jobs.get(job_id)

    def cancel_job(self, job_id: str) -> bool:
        job = self.jobs.get(job_id)
        if job and job.status == JobStatus.QUEUED:
            job.status = JobStatus.CANCELLED
            job.completed_at = time.time()
            return True
        return False


_global_queue = JobQueue()


def get_job_queue() -> JobQueue:
    return _global_queue
