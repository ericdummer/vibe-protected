from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
async def health_check():
    return {"status": "healthy", "message": "Application is running"}


@router.get("/")
async def root():
    return {"message": "Welcome my friends!"}
