from datetime import datetime
from typing import Literal
from pydantic import BaseModel


class DocumentOut(BaseModel):
    id: str
    filename: str
    content_type: str
    size_bytes: int
    status: Literal["uploaded", "indexed"]
    owner_id: str
    created_at: datetime
