from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.deps import get_current_user
from app.models.library import LibraryItem
from app.models.user import User
from app.schemas import LibraryItemCreate, LibraryItemOut

router = APIRouter(prefix="/library", tags=["library"])


@router.get("", response_model=list[LibraryItemOut])
async def list_items(
    client_id: str | None = None, kind: str | None = None,
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db),
):
    query = select(LibraryItem).where(LibraryItem.user_id == user.id)
    if client_id:
        query = query.where(LibraryItem.client_id == client_id)
    if kind:
        query = query.where(LibraryItem.kind == kind)
    result = await db.execute(query.order_by(LibraryItem.created_at.desc()))
    return result.scalars().all()


@router.post("", response_model=LibraryItemOut)
async def create_item(
    payload: LibraryItemCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    item = LibraryItem(user_id=user.id, **payload.model_dump())
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/{item_id}")
async def delete_item(
    item_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(LibraryItem).where(LibraryItem.id == item_id, LibraryItem.user_id == user.id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(404, "Library item not found.")
    await db.delete(item)
    await db.commit()
    return {"ok": True}
