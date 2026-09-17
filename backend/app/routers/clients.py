from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.deps import get_current_user
from app.models.client import Client
from app.models.user import User
from app.schemas import ClientCreate, ClientOut, ClientUpdate

router = APIRouter(prefix="/clients", tags=["clients"])


@router.get("", response_model=list[ClientOut])
async def list_clients(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Client).where(Client.user_id == user.id).order_by(Client.name))
    return result.scalars().all()


@router.post("", response_model=ClientOut)
async def create_client(
    payload: ClientCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    client = Client(user_id=user.id, **payload.model_dump())
    db.add(client)
    await db.commit()
    await db.refresh(client)
    return client


async def _get_owned_client(db: AsyncSession, user_id: str, client_id: str) -> Client:
    result = await db.execute(select(Client).where(Client.id == client_id, Client.user_id == user_id))
    client = result.scalar_one_or_none()
    if not client:
        raise HTTPException(404, "Client not found.")
    return client


@router.patch("/{client_id}", response_model=ClientOut)
async def update_client(
    client_id: str,
    payload: ClientUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    client = await _get_owned_client(db, user.id, client_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(client, key, value)
    await db.commit()
    await db.refresh(client)
    return client


@router.delete("/{client_id}")
async def delete_client(
    client_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    client = await _get_owned_client(db, user.id, client_id)
    await db.delete(client)
    await db.commit()
    return {"ok": True}
