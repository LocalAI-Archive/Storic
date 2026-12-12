"""Loopback HTTP boundary for the desktop archive."""

from fastapi import FastAPI, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from starlette.datastructures import Headers
from starlette.exceptions import HTTPException

from . import config, pdf_extract, services, storage
from .schemas import (
    AskRequest, BackendError, EditDocumentRequest, ErrorDetail, FileDocumentRequest,
    InvalidInputError, Response, ServerError,
)

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


def error_response(error: BackendError, status: int | None = None):
    body = Response(ok=False, error=ErrorDetail(code=error.code, message=error.message))
    return JSONResponse(body.model_dump(), status_code=status or error.status_code)


@app.exception_handler(BackendError)
async def backend_error(request, exc):
    return error_response(exc)


@app.exception_handler(RequestValidationError)
async def invalid_request(request, exc):
    return error_response(InvalidInputError("Check the request fields and try again."))


@app.exception_handler(HTTPException)
async def http_error(request, exc):
    return error_response(InvalidInputError("Request could not be processed."), exc.status_code)


@app.exception_handler(Exception)
async def unexpected_error(request, exc):
    # A bug is not a file problem. Starlette re-raises after this response, so uvicorn still
    # prints the traceback in the backend console; the client only sees the generic message.
    return error_response(ServerError())


class DesktopBoundary:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = Headers(scope=scope)
        host = f"{config.BACKEND_HOST}:{config.BACKEND_PORT}"
        write = scope["method"] in {"POST", "PUT", "PATCH", "DELETE"}
        origins = headers.getlist("origin")
        hosts = headers.getlist("host")
        if not (hosts == [host] or (len(hosts) == 1 and hosts[0].lower() in config.TAILNET_HOSTS)):
            response = error_response(InvalidInputError("Invalid host."), 400)
        elif write and (len(origins) != 1 or origins[0] not in config.CORS_ORIGINS):
            response = error_response(InvalidInputError("Invalid origin."), 403)
        else:
            # Bound even chunked requests before multipart parsing fills the disk.
            remaining = pdf_extract.MAX_BYTES + 65536 if scope["path"] == "/api/documents/analyze" else 65536

            async def limited_receive():
                nonlocal remaining
                message = await receive()
                remaining -= len(message.get("body", b""))
                if remaining < 0:
                    raise HTTPException(422)
                return message

            return await self.app(scope, limited_receive, send)
        await response(scope, receive, send)


app.add_middleware(CORSMiddleware, allow_origins=config.CORS_ORIGINS,
                   allow_methods=["GET", "POST", "PATCH"], allow_headers=["Content-Type"])
app.add_middleware(DesktopBoundary)

app.get("/api/health")(services.get_health)
app.get("/api/folders")(services.list_folders)
app.get("/api/documents")(services.list_documents)


@app.post("/api/documents/analyze")
def analyze(file: UploadFile):
    return services.analyze_bytes(file.file.read(pdf_extract.MAX_BYTES + 1), file.filename or "")


@app.post("/api/documents/file")
def file_document(body: FileDocumentRequest):
    return services.file_document(body.upload_id, body.filename, body.folder)


@app.patch("/api/documents/{document_id}")
def edit_document(document_id: str, body: EditDocumentRequest):
    return services.edit_document(document_id, body.filename, body.folder)


@app.post("/api/ask")
def ask(body: AskRequest):
    return services.ask_archive(**body.model_dump())


@app.get("/api/documents/{document_id}/file")
def download(document_id: str):
    path, name = services.get_document_file(document_id)
    ext = path.suffix.lower()
    return FileResponse(path, media_type=storage.MEDIA_TYPES[ext], filename=name,
                        headers={"X-Content-Type-Options": "nosniff"},
                        content_disposition_type="inline" if ext == ".pdf" else "attachment")
