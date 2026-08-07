# Classroom Management App

A real-time classroom management tool. Instructors manage students, assign
lessons, and chat live; students set up their account, view and complete
lessons, edit their profile, and chat with their instructor.

Built with **React (Vite)** on the front end, **Node.js + Express** on the back
end, **Firebase (Firestore)** for storage, **Twilio** for SMS access codes, and
**Socket.io** for real-time chat.

---

## Screenshots

| Screen | File |
| --- | --- |
| Login (phone / email / password) | `screenshots/01-login.png` |
| Instructor — student roster | `screenshots/02-instructor-roster.png` |
| Instructor — live chat | `screenshots/03-instructor-chat.png` |
| Instructor — add student | `screenshots/04-instructor-add-student.png` |
| Instructor — assign lesson | `screenshots/05-instructor-assign-lesson.png` |
| Student — dashboard | `screenshots/06-student-dashboard.png` |
| Student — account setup | `screenshots/07-account-setup.png` |

---

## Project structure

```
classroom-app/
├── backend/                     Express API + Socket.io
│   ├── src/
│   │   ├── server.js            App entry: routes, Socket.io, startup
│   │   ├── config/
│   │   │   └── firebase.js      Firestore init (+ in-memory fallback)
│   │   ├── routes/
│   │   │   ├── authRoutes.js    createAccessCode, validateAccessCode
│   │   │   ├── instructorRoutes.js  addStudent, assignLesson, students, edit, delete
│   │   │   ├── studentRoutes.js loginEmail, validateEmailCode, setupAccount,
│   │   │   │                    loginPassword, myLessons, markLessonDone, editProfile
│   │   │   └── chatRoutes.js    message history
│   │   └── services/
│   │       ├── smsService.js    Twilio (mock-aware)
│   │       ├── emailService.js  Nodemailer (mock-aware)
│   │       ├── helpers.js       code gen, phone id, password hash, JWT
│   │       └── seed.js          seeds a default instructor
│   ├── .env.example
│   └── package.json
│
├── frontend/                    React (Vite)
│   ├── src/
│   │   ├── main.jsx / App.jsx   entry + router
│   │   ├── api/client.js        axios instance (adds JWT)
│   │   ├── context/AuthContext.jsx   auth state + localStorage
│   │   ├── components/          TopBar, ChatPanel, ProtectedRoute
│   │   ├── pages/               Login, SetupAccount, InstructorDashboard, StudentDashboard
│   │   └── styles/global.css
│   ├── .env.example
│   └── package.json
│
└── screenshots/
```

---

## Prerequisites

- **Node.js 18+** (tested on Node 22). Download from https://nodejs.org
- A code editor such as VS Code.

Optional for real SMS/email/database (the app runs without them thanks to
mock mode + an in-memory database fallback):

- A **Firebase** project with Firestore.
- A **Twilio** account (or any SMS provider).
- An SMTP email account (e.g. a Gmail App Password).

---

## Quick start (mock mode — no paid accounts needed)

Open two terminals.

### 1. Backend

```bash
cd backend
cp .env.example .env      # defaults are fine for mock mode
npm install
npm start
```

The server starts on http://localhost:5000. Because no Firebase key is present,
it uses an **in-memory database** and prints a note. It also seeds a default
instructor and prints its phone number:

```
👤 Seeded default instructor with phone +10000000000
🚀 Server running on http://localhost:5000
```

In mock mode, SMS codes and emails are **printed to this terminal** instead of
being sent, so you can copy the 6-digit code from here while testing.

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:5173.

### 3. Log in as the instructor

1. On the login screen, keep the **Phone** tab.
2. Enter the seeded instructor phone `+10000000000` and click **Send code**.
3. Copy the 6-digit code from the **backend terminal** and enter it.
4. You land on the Instructor Dashboard.

### 4. Try the student flow

1. As the instructor, go to **Add student** and add one (any name/phone/email).
   A setup link is printed in the backend terminal (and shown in a banner).
2. Open that link to set a username + password (the Account Setup page).
3. Log out, then log in as the student using either the **Email code** tab
   (code is printed in the backend terminal) or the **Password** tab.

---

## Enabling real Firebase, Twilio, and email

1. **Firebase**: In the Firebase console, create a project, enable Firestore,
   then create a service account key (Project settings → Service accounts →
   Generate new private key). Save the JSON as `backend/serviceAccountKey.json`
   (or point `FIREBASE_SERVICE_ACCOUNT` at its path). On restart you'll see
   "Firebase Admin initialized (Firestore)."

2. **Twilio**: Fill `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and
   `TWILIO_FROM_NUMBER` in `backend/.env`.

3. **Email**: Fill `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, and
   `EMAIL_FROM`. For Gmail, create an App Password and use it as `EMAIL_PASS`.

4. Set `MOCK_MODE=false` in `backend/.env` and restart. SMS and email are now
   sent for real.

---

## API reference

### Auth
- `POST /createAccessCode` — body `{ phoneNumber }`. Generates a 6-digit code,
  stores it, sends via SMS.
- `POST /validateAccessCode` — body `{ phoneNumber, accessCode }`. Clears the
  code on success, returns `{ userType, token, profile }`.

### Instructor
- `POST /addStudent` — body `{ name, phone, email }`. Adds a student, emails a
  setup link.
- `POST /assignLesson` — body `{ studentPhone, title, description }`.
- `GET /students` — list all students.
- `GET /student/:phone` — profile + assigned lessons.
- `PUT /editStudent/:phone` — body `{ name?, email? }`.
- `DELETE /student/:phone` — remove a student.

### Student
- `POST /loginEmail` — body `{ email }`. Emails a 6-digit code.
- `POST /validateEmailCode` — body `{ email, accessCode }`. Returns
  `{ userType, token, profile }`, clears the code.
- `POST /setupAccount` — body `{ token, username, password }`. Stores a hashed
  password from the emailed setup link.
- `POST /loginPassword` — body `{ username, password }`.
- `GET /myLessons?phone=xxx` — all assigned lessons.
- `POST /markLessonDone` — body `{ phone, lessonId }`.
- `PUT /editProfile` — body `{ phone, name, email }`.

### Chat
- `GET /messages?userA=xxx&userB=yyy` — stored message history.
- **Socket.io events**: `joinRoom { me, other }`, `sendMessage { from, to, text }`,
  server emits `newMessage`. Messages are persisted per conversation.

---

## Security notes

- Passwords are hashed with `scrypt` and a per-user salt before storage.
- Authenticated requests carry a **JWT** (`Authorization: Bearer …`); the token
  is issued on successful login and stored client-side.
- Access codes are single-use: they are cleared from the database once
  validated.
- The phone number is saved to `localStorage` as required by the brief.

---

## Notes

- The in-memory database resets whenever the backend restarts. Configure
  Firebase for persistent storage.
- Ports: frontend `5173`, backend `5000`. Change via `frontend/.env`
  (`VITE_API_URL`) and `backend/.env` (`PORT`, `CLIENT_URL`) if needed.
