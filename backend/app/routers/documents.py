from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4
from bson import ObjectId
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from app.core.config import settings
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.document import DocumentOut

router = APIRouter(prefix="/api/documents", tags=["Documents"])

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


def serialize_document(doc: dict) -> DocumentOut:
    return DocumentOut(
        id=str(doc["_id"]),
        filename=doc["filename"],
        content_type=doc["content_type"],
        size_bytes=doc["size_bytes"],
        status=doc.get("status", "uploaded"),
        owner_id=doc["owner_id"],
        created_at=doc["created_at"],
    )


@router.get("", response_model=list[DocumentOut])
async def list_documents(current_user: dict = Depends(get_current_user)):
    db = get_db()
    cursor = db.documents.find({"owner_id": current_user["id"]}).sort("created_at", -1)
    docs = await cursor.to_list(length=200)
    return [serialize_document(d) for d in docs]


@router.post("", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    safe_name = Path(file.filename or "").name.strip()
    if not safe_name:
        raise HTTPException(status_code=400, detail="Filename is required.")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file cannot be empty.")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 10 MB limit.")

    user_dir = Path(settings.UPLOAD_DIR) / current_user["id"]
    user_dir.mkdir(parents=True, exist_ok=True)
    dest_path = user_dir / f"{uuid4().hex}_{safe_name}"
    dest_path.write_bytes(content)

    db = get_db()
    now = datetime.now(timezone.utc)
    doc = {
        "filename": safe_name,
        "content_type": file.content_type or "application/octet-stream",
        "size_bytes": len(content),
        "status": "uploaded",
        "storage_path": str(dest_path),
        "owner_id": current_user["id"],
        "created_at": now,
    }
    res = await db.documents.insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize_document(doc)


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(doc_id: str, current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(doc_id):
        raise HTTPException(status_code=400, detail="Invalid document ID.")

    db = get_db()
    deleted = await db.documents.find_one_and_delete(
        {"_id": ObjectId(doc_id), "owner_id": current_user["id"]}
    )
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found.")

    storage_path = deleted.get("storage_path")
    if isinstance(storage_path, str) and storage_path:
        Path(storage_path).unlink(missing_ok=True)
