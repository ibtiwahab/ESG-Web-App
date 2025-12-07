# 🌍 ESG Connect — Impact Tracking & Investment Platform

> A full-stack MERN (MongoDB, Express, React, Node.js) platform for sustainable business investments.
> ESG Connect enables investors, business owners, and admins to collaborate, track impact, and visualize ESG (Environmental, Social, Governance) performance through an interactive dashboard.

---

## 🚀 Features

### 🧩 Core Modules

| Role                    | Capabilities                                                                     |
| ----------------------- | -------------------------------------------------------------------------------- |
| **Business Owner**      | Create and manage posts, track ESG metrics, visualize sustainability impact      |
| **Investor**            | Browse approved businesses, review ESG data, follow and comment on opportunities |
| **Admin / Super Admin** | Approve or reject posts, manage users, and oversee overall ESG performance       |

---

### 📊 Impact Tracking Dashboard

A dedicated dashboard for investors and business owners featuring:

* **Live ESG Visualization** (Environmental, Social, Governance scores)
* **Key Impact Metrics:** carbon reduction, community engagement, governance compliance, etc.
* **Interactive Charts** powered by Chart.js / Recharts
* **CSV / JSON Export** for analytics
* **Automatic data retrieval** directly from the `Post` collection in MongoDB

---

### 🧠 Smart System Architecture

* **Role-based access** using JWT Authentication
* **Real-time ESG data** from the Post model
* **Secure APIs** for posts, comments, investors, and admins
* **Modular structure** with separate controllers, routes, and models
* **TailwindCSS-based dashboard UI**

---

## 🏗️ Tech Stack

**Frontend:**

* React.js
* React Router DOM
* Axios
* Tailwind CSS
* Chart.js / Recharts

**Backend:**

* Node.js + Express
* MongoDB + Mongoose
* JWT Authentication
* Nodemailer (for email config)
* Bcrypt (for secure passwords)

---

## 📁 Folder Structure

```
root/
├── backend/
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── postController.js
│   │   ├── commentController.js
│   │   └── impactController.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Post.js
│   │   ├── Comment.js
│   │   └── Interest.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── commentRoutes.js
│   │   ├── investorRoutes.js
│   │   └── postRoutes.js
│   ├── config/
│   │   ├── db.js
│   │   └── emailConfig.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── HomePage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── InvestorDashboard.jsx
│   │   │   ├── BusinessOwnerDashboard.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── SuperAdminDashboard.jsx
│   │   │   └── ImpactDashboard.jsx
│   │   ├── api.js
│   │   ├── ProtectedRoute.jsx
│   │   └── App.js
│   └── package.json
│
└── README.md
```

---

## ⚙️ Installation & Setup

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/<your-username>/esg-connect.git
cd esg-connect
```

### 2️⃣ Install Backend Dependencies

```bash
cd backend
npm install
```

### 3️⃣ Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

---

## 🧩 Environment Variables

Create a `.env` file in `/backend` with the following:

```
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/esgconnect
JWT_SECRET=your_jwt_secret
EMAIL_USER=your_email@example.com
EMAIL_PASS=your_email_password
FRONTEND_URL=http://localhost:3000
```

---

## ▶️ Running the Application

### Start Backend Server

```bash
cd backend
npm run dev
```

### Start Frontend

```bash
cd ../frontend
npm start
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🌿 API Endpoints Overview

### 🔐 Authentication

| Method | Endpoint             | Description       |
| ------ | -------------------- | ----------------- |
| `POST` | `/api/auth/register` | Register new user |
| `POST` | `/api/auth/login`    | Login and get JWT |

### 🏢 Business Posts

| Method   | Endpoint            | Description                |
| -------- | ------------------- | -------------------------- |
| `POST`   | `/api/posts/create` | Create a new business post |
| `GET`    | `/api/posts`        | Get all approved posts     |
| `GET`    | `/api/posts/:id`    | Get post details           |
| `PUT`    | `/api/posts/:id`    | Update a post              |
| `DELETE` | `/api/posts/:id`    | Delete a post              |

### 💬 Comments

| Method | Endpoint                | Description                 |
| ------ | ----------------------- | --------------------------- |
| `POST` | `/api/comments/:postId` | Add comment                 |
| `GET`  | `/api/comments/:postId` | Get all comments for a post |

### 📊 Impact Dashboard

| Method | Endpoint           | Description                            |
| ------ | ------------------ | -------------------------------------- |
| `GET`  | `/api/impact`      | Fetch ESG data (from Posts)            |
| `POST` | `/api/impact/sync` | (Optional) Sync ESG data for analytics |

---

## 🔒 Roles & Access

| Role               | Permissions                                 |
| ------------------ | ------------------------------------------- |
| **Investor**       | View approved posts, ESG dashboard          |
| **Business Owner** | Create & manage posts, view ESG impact      |
| **Admin**          | Review, approve, or reject posts            |
| **Super Admin**    | Manage admins, monitor platform-wide impact |



## 💡 Author

**Developed by:**
**Ibtihaj Wahab**
Web Developer | MERN Stack Developer | Software Engineer

