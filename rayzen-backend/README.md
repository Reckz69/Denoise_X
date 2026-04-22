# Rayzen Backend

AI-powered X-ray denoising and enhancement backend API

## Setup

1. Create virtual environment:
```bash
cd rayzen-backend
python -m venv venv
source venv/bin/activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

Place the Keras enhancement model at:
```bash
ml_models/n2n_unet_best_weights04.keras
```

3. Configure environment:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Start Redis and PostgreSQL:
```bash
# Using Docker
docker run -d --name redis -p 6379:6379 redis
docker run -d --name postgres -p 5432:5432 -e POSTGRES_DB=rayzen -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres postgres
```

5. Run the server:
```bash
uvicorn app.main:app --reload
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/login/oauth` - OAuth login
- `GET /api/v1/auth/me` - Get current user
- `POST /api/v1/auth/logout` - Logout

### Images
- `POST /api/v1/images/upload` - Upload X-ray image or DICOM
- `GET /api/v1/images/` - List user images
- `GET /api/v1/images/{id}` - Get image details
- `GET /api/v1/images/{id}/download` - Download image
- `POST /api/v1/images/analyze/{id}` - Enhance image with ML model
- `DELETE /api/v1/images/{id}` - Delete image
