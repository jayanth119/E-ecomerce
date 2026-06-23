# Electric Electro Platform

A premium Next.js and Django-based hardware e-commerce platform for sourcing microcontrollers, ICs, passives, sensors, and structural component groups. The project includes wishlist capabilities, a real-time cart count badge system, customizable equipment options, and structural category navigation.

---

## 🔑 Demo Credentials

Use the following credentials to access the platform with different user roles:

### 1. Administrative Account (Admin Panel & Platform Control)
* **Email:** `admin@precare.com`
* **Password:** `AdminPassword123`
* **Access Link:** `/admin` page or Django admin portal `/admin` on backend

### 2. Standard Customer Account (Shopping & Wishlist)
* **Email:** `customer@precare.com`
* **Password:** `CustomerPassword123`

---

## 🛠️ How to Run the Project

Follow these instructions to start both the Django API backend server and the Next.js frontend dev server.

### 1. Backend Setup & Startup (Django)

1. Open a new terminal and navigate to the backend directory:
   ```bash
   cd ecommerce-backend
   ```

2. Activate the Python virtual environment:
   * **macOS / Linux:**
     ```bash
     source venv/bin/activate
     ```
   * **Windows:**
     ```cmd
     venv\Scripts\activate
     ```

3. Install requirements (if not already installed):
   ```bash
   pip install -r requirements.txt
   ```

4. Run database migrations (optional, if you're setting up fresh):
   ```bash
   python manage.py migrate
   ```

5. Start the development server:
   ```bash
   python manage.py runserver
   ```
   The backend server will run at `http://127.0.0.1:8000/`.

---

### 2. Frontend Setup & Startup (Next.js)

1. Open a second terminal window and navigate to the frontend directory:
   ```bash
   cd ecommerce-frontend
   ```

2. Install npm dependencies:
   ```bash
   npm install
   ```

3. Start the dev server:
   ```bash
   npm run dev
   ```
   The frontend will run at `http://localhost:3000/`.

---

## 📦 Features Implemented
* **Wishlist Page (`/wishlist`):** Manage saved hardware components, add items directly to the shopping cart, and sync states seamlessly.
* **Dynamic Cart Badge:** Displays actual quantity of components currently added to the cart, updated via custom event bus notifications.
* **Component Details & Equipment Customization:** Add optional technical specifications and customizations to items before checkout.
* **Responsive Category Browsing:** Explore components by groups (Microcontrollers, ICs, Sensors, and Passives).
