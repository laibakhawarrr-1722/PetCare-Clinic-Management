# PetCare — Veterinary Clinic Management System

A React + Vite frontend for the existing Python Flask and MySQL PetCare backend.

## Run locally

1. Make sure XAMPP MySQL is running.
2. In the existing backend terminal, start Flask:
   `python app.py`
3. Open this frontend folder in VS Code.
4. Open a new terminal in this folder and run:
   `npm install`
   `npm run dev`
5. Open the local URL printed by Vite (usually http://localhost:5173).

## Backend connection

The frontend uses `http://127.0.0.1:5000` by default. To change it, copy `.env.example` to `.env` and set `VITE_API_BASE_URL`.

Your Flask backend must have CORS enabled (the supplied backend already uses `flask_cors.CORS(app)`).

## Existing API routes used

- GET/POST `/api/owners`
- GET/POST/PUT/DELETE `/api/pets` (PUT/DELETE use `/api/pets/:pet_id`)
- GET/POST `/api/doctors`
- GET/POST `/api/appointments`
- GET/POST `/api/medical-records`
- GET/POST `/api/vaccinations`

Note: the current backend only supports updating/deleting pets. The frontend does not pretend other modules support edit/delete.
