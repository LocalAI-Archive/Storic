"""Public desktop API and safe, displayable errors."""
from typing import Annotated, Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field, FiniteFloat

ALLOWED_FOLDERS = ("Invoices", "Contracts", "Insurance", "Bank", "Taxes", "Medical", "Other")
DOC_TYPE_TO_FOLDER = {
    "invoice": "Invoices", "receipt": "Invoices", "contract": "Contracts",
    "terms": "Contracts", "bank": "Bank", "insurance": "Insurance",
    "tax": "Taxes", "medical": "Medical", "letter": "Other", "other": "Other",
}
T = TypeVar("T")


class ResponseMeta(BaseModel):
    model: str | None = None
    device: str | None = None
    duration_s: FiniteFloat | None = None
    tokens_per_s: FiniteFloat | None = None


class ErrorDetail(BaseModel):
    code: Literal["server_offline", "model_not_found", "invalid_input", "invalid_response",
                  "timeout", "file_error", "not_fileable", "search_error", "server_error"]
    message: str


class Response(BaseModel, Generic[T]):
    ok: bool = True
    result: T | None = None
    warnings: list[str] = Field(default_factory=list)
    meta: ResponseMeta | None = None
    error: ErrorDetail | None = None


class HealthStatus(BaseModel):
    status: Literal["online", "offline"] = "online"
    host_label: str
    lemonade_reachable: bool = True
    active_model: str | None = None
    device: str | None = None
    tokens_per_s: FiniteFloat | None = None
    telemetry: Literal[False] = False


class PageQuality(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    page_number: int = Field(ge=1)
    status: Literal["green", "yellow", "red"]
    issues: list[str]
    metrics: dict[str, FiniteFloat]


class DocumentQuality(BaseModel):
    field_matches: dict[str, bool] | None = None
    status: Literal["green", "yellow"]
    image_checks: list[PageQuality] | None = None
    missing_fields: list[str] = Field(default_factory=list)
    math_ok: bool | None = None
    message: str | None = None


class DocumentAnalysis(BaseModel):
    upload_id: str
    original_filename: str
    doc_type: str
    title: str | None = None
    date: str | None = None
    sender: str | None = None
    amount: FiniteFloat | None = None
    currency: str | None = None
    items: list[str] | None = None
    summary: str | None = None
    language: str | None = None
    suggested_filename: str
    suggested_folder: str
    reason: str | None = None
    confidence: float = Field(ge=0, le=1)
    quality: DocumentQuality
    # Keep the original text-PDF response shape when these fields do not apply.
    invoice_number: str | None = Field(default=None, exclude_if=lambda v: v is None)
    net_amount: FiniteFloat | None = Field(default=None, exclude_if=lambda v: v is None)
    vat_amount: FiniteFloat | None = Field(default=None, exclude_if=lambda v: v is None)
    gross_amount: FiniteFloat | None = Field(default=None, exclude_if=lambda v: v is None)
    page_sha256: list[str] | None = Field(default=None, exclude_if=lambda v: v is None)


class FiledDocument(BaseModel):
    document_id: str
    filename: str
    folder: str
    folder_created: bool
    indexed: bool = True
    sha256: str


class SearchSource(BaseModel):
    document_id: str
    filename: str
    folder: str
    page: int = Field(ge=1)
    snippet: str
    score: FiniteFloat


class SearchAnswer(BaseModel):
    answer: str
    sources: list[SearchSource] = Field(default_factory=list)


class FolderCount(BaseModel):
    name: str
    count: int


class FolderOverview(BaseModel):
    total_documents: int
    folders: list[FolderCount]


class DocumentItem(BaseModel):
    document_id: str
    filename: str
    folder: str
    doc_type: str
    date: str | None
    sender: str | None
    amount: FiniteFloat | None
    currency: str | None
    status: Literal["filed"]
    file_url: str
    sha256: str


class DocumentList(BaseModel):
    documents: list[DocumentItem]


class EditDocumentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    filename: str
    folder: str


class FileDocumentRequest(EditDocumentRequest):
    upload_id: str


DocumentId = Annotated[str, Field(pattern=r"^doc_[a-zA-Z0-9_-]{1,64}$")]


class AskRequest(BaseModel):
    previous_question: str | None = Field(default=None, max_length=600)
    previous_document_ids: list[DocumentId] = Field(default_factory=list, max_length=6)
    document_id: DocumentId | None = None
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    question: str = Field(min_length=1, max_length=4000)


class BackendError(Exception):
    code: str
    message: str
    status_code: int

    def __init__(self, message: str | None = None):
        self.message = message or self.message
        super().__init__(self.message)


class InvalidInputError(BackendError):
    code, status_code = "invalid_input", 422
    message = "Choose a supported, non-empty file."


class FileError(BackendError):
    code, status_code = "file_error", 500
    message = "Could not access the file. Check the archive and try again."


class NotFileableError(BackendError):
    code, status_code = "not_fileable", 409
    message = "Analyze the document again before filing it."


class SearchError(BackendError):
    code, status_code = "search_error", 500
    message = "Storic couldn't search the archive. Try again."


class ServerError(BackendError):
    code, status_code = "server_error", 500
    message = "Storic hit an unexpected error. Try again."


class ServerOfflineError(BackendError):
    code, status_code = "server_offline", 503
    message = "Local AI server not reachable. Is Lemonade running?"


class ModelNotFoundError(BackendError):
    code, status_code = "model_not_found", 503
    message = "Model missing: check the configured model in Lemonade."


class ModelTimeoutError(BackendError):
    code, status_code = "timeout", 504
    message = "This is taking too long. Please try again."


class InvalidModelResponseError(BackendError):
    code, status_code = "invalid_response", 502
    message = "Unclear answer, please try again."
