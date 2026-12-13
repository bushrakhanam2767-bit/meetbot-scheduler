# MeetBot

Meeting scheduling and dashboard app.

## Stack
- Backend: Django + Django REST Framework, SQLite, Python venv
- Frontend: React + Vite, TypeScript, MUI, React Router, Redux Toolkit, Axios

## Run backend
```
cd E:\Reactjs\backend
.\.venv\Scripts\python.exe -m pip install -r requirements.txt  # if needed
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_demo
.\.venv\Scripts\python.exe manage.py runserver 8000
```

## Run frontend
```
cd E:\Reactjs\frontend
npm install      # if needed
npm run dev -- --port 5173 --strictPort
```

## Demo login
- Email: `manager@meetbot.dev`
- Password: `Demo@12345`

Navigate to http://localhost:5173 (frontend) and http://127.0.0.1:8000 (backend).