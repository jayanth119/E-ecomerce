# End-to-End Web App Routes and Page Documentation

This document provides a comprehensive reference of all frontend page routes, user flows, and backend API endpoints of the platform.

---

## Frontend Page Routes (Next.js)

| Route Path | Description | Allowed Roles | Query Parameters / Dynamics |
| :--- | :--- | :--- | :--- |
| `/` | **Homepage**: Displays platform features, popular categories grid, featured products, and call-to-actions. | Everyone | None |
| `/catalog` | **Component Catalog**: Filterable grid displaying components. Includes sidebar search, category selection dropdowns, brand filtering, and stock switches. | Everyone | `?category=[id/slug]`, `?search=[term]` |
| `/product/[slug]` | **Product Details**: Deep technical specs, variant package selector, checkbox-based equipment add-ons/customizations selector, and quantity cart controls. | Everyone | `[slug]` (Product URL slug) |
| `/cart` | **Shopping Cart**: View items, change quantities, remove items, validate and apply coupons (`ELECTRO10`, `FREE50`), and view a pricing breakdown (Subtotal, GST 18%, Shipping Fee, Coupon Discount). | Registered Users | None |
| `/checkout` | **Checkout Flow**: Address book selector, new address creation modal, payment method selector (COD, simulated Stripe/Razorpay), and billing summary review. | Registered Users | None |
| `/profile` | **User Profile**: Account parameters, saved addresses list (with address deletion), and complete customer order placement history. | Registered Users | None |
| `/track-order` | **Order Tracking**: Visual stage progress timeline (`Placed` -> `Packed` -> `Shipped` -> `Delivered`) and deep shipment detail metrics. | Registered Users | `?orderId=[UUID]` |
| `/bom-upload` | **BOM Uploader**: CSV/TXT file reader or copy-paste field. Resolves list parts against catalog SKUs and performs bulk add-to-cart. | Registered Users | None |
| `/admin` | **Administration Console**: Tabbed dashboard with Overview Telemetry, Product Inventory CRUD, customizable Equipment Option CRUD, and Order Shipping Status updates. | Admin, Super Admin | None |
| `/login` | **Authentication Login**: Secure sign-in to retrieve JWT credentials. | Unauthenticated | None |
| `/register` | **Customer Registration**: Create a customer profile. | Unauthenticated | None |

---

## Backend API Endpoints (Django REST Framework)

### 1. Authentication
* `POST /api/auth/login/`: Accepts email and password; returns JWT access/refresh tokens.
* `POST /api/auth/register/`: Registers a new customer profile.
* `POST /api/auth/refresh/`: Requests a fresh access token using a refresh token.

### 2. Catalog & Products
* `GET /api/products/`: Lists active catalog products. Supports DjangoFilter query parameters (`?category=[id]`, `?brand=[id]`, `?search=[term]`).
* `POST /api/products/` *(Admin Only)*: Creates a new catalog component.
* `PUT /api/products/[id]/` *(Admin Only)*: Updates product details, stock, or attached equipment options.
* `DELETE /api/products/[id]/` *(Admin Only)*: Inactivates/deletes a product.
* `GET /api/categories/`: Lists catalog product categories.
* `POST /api/categories/` *(Admin Only)*: Creates a category.
* `GET /api/brands/`: Lists product manufacturing brands.
* `POST /api/brands/` *(Admin Only)*: Creates a brand.

### 3. Equipment Options Add-ons
* `GET /api/equipment-options/`: Lists active optional customization add-ons.
* `POST /api/equipment-options/` *(Admin Only)*: Creates a new equipment option.
* `PUT /api/equipment-options/[id]/` *(Admin Only)*: Edits an option's surcharge fee, descriptions, or status.

### 4. Cart Operations
* `GET /api/cart/`: Retrieves the current user's shopping cart items.
* `POST /api/cart/add/`: Adds an item (base product or specific variant package) to the cart along with checked `equipment_option_ids`.
* `POST /api/cart/update/`: Changes the quantity of a specific cart line item using its unique `id` key.
* `POST /api/cart/remove/`: Removes a line item from the cart.

### 5. Orders & Tracking
* `GET /api/orders/`: Lists placement history for the logged-in customer. If requested by an administrator, returns all orders.
* `POST /api/orders/`: Finalizes checkout cart. Copies items and options, subtracts stock, logs payment, and returns order ID.
* `GET /api/orders/[id]/`: Returns detailed order summaries (address, billing, status, subtotal, and options) for tracking.
* `PATCH /api/orders/[id]/` *(Admin Only)*: Updates tracking status (`PENDING`, `CONFIRMED`, `PACKED`, `SHIPPED`, `DELIVERED`, `CANCELLED`).

### 6. Address Book & Coupons
* `GET /api/addresses/`: Lists saved shipping addresses.
* `POST /api/addresses/`: Adds a new shipping address.
* `DELETE /api/addresses/[id]/`: Deletes a saved address.
* `POST /api/coupons/validate/`: Validates code validity, expiry, and min order values.

### 7. Telemetry & Analytics
* `GET /api/admin/dashboard/` *(Admin Only)*: Returns analytics overview metrics and monthly growth graphs.
