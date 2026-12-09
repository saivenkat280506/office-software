"""
FastAPI REST Service for the Document Conversion Engine.
Provides synchronous and asynchronous endpoints, job status tracking, and dependency health checks.
"""
import base64
import os
import shutil
from typing import Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, BackgroundTasks
from starlette.background import BackgroundTask
from starlette.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from .models import ConversionOptions, FidelityReport
from .pipeline import convert_document, release_output
from .queue.job_queue import get_job_queue, JobStatus

app = FastAPI(
    title="Document Conversion Engine API",
    description="Multi-format converter producing high-fidelity Word DOCX files with fidelity reporting.",
    version="1.0.0"
)

# Enable CORS for desktop/web frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

job_queue = get_job_queue()

# Uploads are held in memory (and re-read by the converters), so cap them.
MAX_UPLOAD_BYTES = int(os.environ.get("CONVERTER_MAX_UPLOAD_MB", "100")) * 1024 * 1024


async def read_upload(file: UploadFile) -> bytes:
    """Reads an upload in chunks, rejecting it with 413 once it exceeds the cap."""
    chunks = []
    total = 0
    while True:
        chunk = await file.read(1024 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"File is larger than the {MAX_UPLOAD_BYTES // (1024 * 1024)} MB upload limit",
            )
        chunks.append(chunk)
    return b"".join(chunks)


@app.get("/health")
def health_check():
    """
    Checks engine dependencies: Pandoc, LibreOffice, and Tesseract.
    """
    soffice_path = shutil.which("soffice") or "/opt/homebrew/bin/soffice"
    pandoc_path = shutil.which("pandoc") or "/opt/homebrew/bin/pandoc"
    tesseract_path = shutil.which("tesseract") or "/opt/homebrew/bin/tesseract"

    return {
        "status": "online",
        "dependencies": {
            "pandoc": {
                "installed": os.path.exists(pandoc_path) if pandoc_path else False,
                "path": pandoc_path
            },
            "libreoffice": {
                "installed": os.path.exists(soffice_path) if soffice_path else False,
                "path": soffice_path
            },
            "tesseract_ocr": {
                "installed": os.path.exists(tesseract_path) if tesseract_path else False,
                "path": tesseract_path
            }
        }
    }


@app.post("/convert")
async def convert_file_sync(
    file: UploadFile = File(...),
    format_hint: Optional[str] = Form(None),
    password: Optional[str] = Form(None),
    ocr_language: str = Form("eng"),
    min_fidelity_threshold: float = Form(60.0)
):
    """
    Synchronously converts an uploaded document and returns JSON with fidelity report
    and Base64-encoded DOCX payload.
    """
    file_bytes = await read_upload(file)
    filename = file.filename or "document"

    options = ConversionOptions(
        format_hint=format_hint,
        password=password,
        ocr_language=ocr_language,
        min_fidelity_threshold=min_fidelity_threshold
    )

    # Conversion is blocking (subprocesses, OCR): keep the event loop free.
    result = await run_in_threadpool(
        convert_document, input_source=file_bytes, filename=filename, options=options
    )

    docx_base64 = ""
    try:
        if result.docx_path and os.path.exists(result.docx_path):
            with open(result.docx_path, "rb") as df:
                docx_base64 = base64.b64encode(df.read()).decode("utf-8")
    finally:
        release_output(result.docx_path)

    return {
        "success": result.success,
        "filename": f"{os.path.splitext(filename)[0]}.docx",
        "docx_base64": docx_base64,
        "report": result.report.model_dump(),
        "error_message": result.error_message
    }


@app.post("/convert/download")
async def convert_file_download(
    file: UploadFile = File(...),
    format_hint: Optional[str] = Form(None),
    password: Optional[str] = Form(None)
):
    """
    Synchronously converts and returns the DOCX file directly as a binary attachment.
    """
    file_bytes = await read_upload(file)
    filename = file.filename or "document"

    options = ConversionOptions(format_hint=format_hint, password=password)
    result = await run_in_threadpool(
        convert_document, input_source=file_bytes, filename=filename, options=options
    )

    if not result.success or not result.docx_path or not os.path.exists(result.docx_path):
        release_output(result.docx_path)
        raise HTTPException(status_code=422, detail=result.error_message or "Conversion failed")

    out_name = f"{os.path.splitext(filename)[0]}.docx"
    return FileResponse(
        path=result.docx_path,
        filename=out_name,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"X-Fidelity-Score": str(result.report.fidelity_score)},
        background=BackgroundTask(release_output, result.docx_path)
    )


@app.post("/convert/async")
async def convert_file_async(
    file: UploadFile = File(...),
    format_hint: Optional[str] = Form(None),
    password: Optional[str] = Form(None)
):
    """
    Asynchronously enqueues a conversion job for long-running conversions (OCR/complex PDFs).
    Returns job_id for status polling.
    """
    file_bytes = await read_upload(file)
    filename = file.filename or "document"

    options = ConversionOptions(format_hint=format_hint, password=password)
    job_id = job_queue.submit_job(file_bytes=file_bytes, filename=filename, options=options)

    return {
        "job_id": job_id,
        "status": "queued",
        "filename": filename
    }


@app.get("/jobs/{job_id}")
def get_job_status(job_id: str):
    """
    Retrieves the status and fidelity report of an asynchronous conversion job.
    """
    job = job_queue.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job '{job_id}' not found")

    response = {
        "job_id": job.id,
        "filename": job.filename,
        "status": job.status.value,
        "progress": job.progress,
        "created_at": job.created_at,
        "started_at": job.started_at,
        "completed_at": job.completed_at,
        "error": job.error,
    }

    if job.result:
        response["report"] = job.result.report.model_dump()
        response["success"] = job.result.success

    return response


@app.get("/jobs/{job_id}/download")
def download_job_result(job_id: str):
    """
    Downloads the converted DOCX output for a completed job.
    """
    job = job_queue.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    if job.status != JobStatus.COMPLETED or not job.output_path or not os.path.exists(job.output_path):
        raise HTTPException(status_code=400, detail=f"Job output is not ready (status: {job.status.value})")

    out_name = f"{os.path.splitext(job.filename)[0]}.docx"
    return FileResponse(
        path=job.output_path,
        filename=out_name,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )


@app.post("/jobs/{job_id}/cancel")
def cancel_job(job_id: str):
    """
    Cancels a pending queued conversion job.
    """
    success = job_queue.cancel_job(job_id)
    if not success:
        raise HTTPException(status_code=400, detail="Could not cancel job (already running or completed)")
    return {"job_id": job_id, "status": "cancelled"}
