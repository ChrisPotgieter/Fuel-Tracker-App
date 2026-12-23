# Fuel Tracker (FRSM)

Fuel Tracker is the mobile app for Fuel Rebate Solution Management. Staff use it on site to check tank levels, record fuel purchases, and record fuel dispensed to vehicles or moved between tanks. Records live in Firebase and stay in step with the web platform.

A signed-in user belongs to one company (`primaryCompanyId` on the user profile). After login the app loads that company's tanks, vehicles, drivers, areas, work descriptions, and produce types, then shows only that company's data.

## Roles

The user profile stores a role: **client**, **accountant**, or **admin**. The mobile app does not open a different set of screens per role. After sign-in, each of these roles uses the same pages. The role stays on the signed-in profile for the wider platform.

| Role | What they do in this app |
| --- | --- |
| Client | Day-to-day fuel recording: check tanks, log a purchase, log a dispense. |
| Accountant | Same screens, used to capture or review fuel movements for the company. |
| Admin | Same screens, for the company they are signed in against. |

Access is gated by sign-in and by company membership. An unsigned user is sent to Login. A signed-in user who opens Login or Forgot password is sent to Home.

## Overall logic

1. **Startup.** The root layout starts Firebase Auth listening. Until that first auth check finishes, the app waits. An unsigned session goes to Login. A signed-in session loads the user document from Firestore.
2. **Company context.** The profile's `primaryCompanyId` is the company key. The app then loads:
   - company name
   - active storage and transfer units
   - active vehicles, drivers, and areas
   - work descriptions and produce types stored on the company profile
3. **Home.** Tank cards come from active units for that company, plus each unit's latest purchase. Transaction history is paged from the `history` collection, split into Storage and Transfer. The tank filter is saved on the company (`companies/{companyId}/settings/tankOverview`) so the same selection is reused later.
4. **Purchases and dispenses.** Both forms are four-step wizards. Submit writes a transaction, updates tank balances, and adds a history row. Fuel is costed with FIFO batches on each unit, matching the web app. After a successful save, Done returns to Home.
5. **Stock transfers.** Dispensing from a storage tank into a transfer unit is a stock transfer. The app writes the outbound dispatch and a linked inbound transfer on the destination unit, then recalculates both units.
6. **Guards on save.** A dispense cannot take more litres than the source tank holds. A purchase or transfer cannot fill a tank past its size. A vehicle km/hour reading cannot go backwards against earlier or later dispenses for that vehicle.

```text
Login ──► Home ──► menu ──► New Dispense
                      └──► New Purchase
                      └──► Logout ──► Login

Forgot password ◄── Login
```

## Pages

Open the menu on Home to reach New Dispense, New Purchase, or Logout.

<p>
  <img src="docs/screenshots/menu.png" alt="Home menu with Home, New Dispense, New Purchase, and Logout" width="280" />
</p>

### Login

Email and password sign-in. Empty fields and a password shorter than 6 characters are blocked on the form. A failed Firebase attempt shows a short message (unknown user, wrong password, too many attempts, and so on). **Forgot Password?** opens the reset screen. **Register** opens the web registration page. A successful sign-in goes to Home.

<p>
  <img src="docs/screenshots/login.png" alt="Login page" width="280" />
</p>

### Forgot password

The user enters the account email and taps **Send Reset Link**. Firebase sends the reset email. The screen then asks the user to check that inbox. **Back to Login** returns to Login.

<p>
  <img src="docs/screenshots/forgot-password.png" alt="Forgot password page" width="280" />
</p>

### Home

The company dashboard. The header shows the company name and opens the menu.

- **Tank overview** is a sideways list of active storage and transfer tanks. Each card shows fill level, current litres, capacity, remaining space, price per litre, and how recently the tank changed. **Filter** chooses which tanks stay on the list. That choice is saved for the company.
- **Transaction history** lists recent purchases and dispenses, split into **Storage** and **Transfer**. **Load more** fetches the next page when more rows exist.

<p>
  <img src="docs/screenshots/home.png" alt="Home page with tank overview and transaction history" width="280" />
</p>

### New Dispense

A four-step form that records fuel leaving a tank.

1. **Fuel source** — dispense from a storage or transfer tank, choose the tank, then say where the fuel is going. From storage, the destination can be a usage vehicle or another transfer tank. From a transfer tank, the destination is a usage vehicle. An order number is optional. Storage to transfer tank is a stock transfer.
2. **Vehicle details** — vehicle, km or hours, and driver. These fields are required for a vehicle dispense. A stock transfer skips them.
3. **Work information** — area, work description, and produce. A stock transfer locks these to "Stock Transfer".
4. **Dispense details** — litres, business or private purpose, and the date. The app blocks a quantity the source tank cannot cover, and a transfer that would overfill the destination tank.

Submit writes the transaction, updates the tank (and the destination tank on a stock transfer), recalculates FIFO balances, and adds a history row. Done returns to Home.

<p>
  <img src="docs/screenshots/new-dispense.png" alt="New Dispense fuel source step" width="280" />
</p>

### New Purchase

A four-step form that records fuel added to a tank.

1. **Supplier details** — company name and VAT filled from the company record, plus an optional order number.
2. **Unit selection** — the storage or transfer tank that receives the fuel, with its current balance, price, and fill level.
3. **Purchase details** — litres, price per litre, and invoice number. The app warns when the litres would pass 90% of tank size, and blocks a quantity that would pass the tank size.
4. **Confirm purchase** — the date of the delivery.

Submit writes the purchase, updates the tank balance and FIFO batches, recalculates the unit, and adds a history row. Done returns to Home.

<p>
  <img src="docs/screenshots/new-purchase.png" alt="New Purchase supplier details step" width="280" />
</p>

## Run it

From the project root:

```bash
npm install
npm start
```

In the Expo terminal, press `a` for the Android emulator or scan the QR code with Expo Go. Store builds are described in [deploy.md](deploy.md).
