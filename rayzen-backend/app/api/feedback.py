from fastapi import APIRouter, HTTPException, status
from app.schemas.schemas import FeedbackRequest, FeedbackResponse
from app.services.email_service import send_feedback_email
from app.core.config import settings

router = APIRouter(prefix="/feedback", tags=["Feedback"])


@router.post("/", response_model=FeedbackResponse)
async def submit_feedback(request: FeedbackRequest):
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        return FeedbackResponse(message="Thank you for your feedback! (Email service not configured)")
    
    success = send_feedback_email(
        email=request.email,
        liked=request.liked,
        improvement=request.improvement
    )
    
    if success:
        return FeedbackResponse(message="Thank you for your feedback!")
    else:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to send feedback. Please try again later."
        )