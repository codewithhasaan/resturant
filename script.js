/* ==========================================================
   Quick Bite Restaurant - Application Logic
   Web Technologies, Assignment #4
   ========================================================== */

"use strict";

/* ---------- 1. Data: menu stored as an array of objects ---------- */
const MENU = [
  {
    category: "Burger", icon: "🍔",
    options: [
      { name: "Zinger", price: 450 },
      { name: "Beef", price: 550 },
      { name: "Chicken", price: 350 },
      { name: "None", price: 0 }
    ]
  },
  {
    category: "Pizza", icon: "🍕",
    options: [
      { name: "Small", price: 600 },
      { name: "Medium", price: 950 },
      { name: "Large", price: 1400 },
      { name: "None", price: 0 }
    ]
  },
  {
    category: "Fries", icon: "🍟",
    options: [
      { name: "Regular", price: 150 },
      { name: "Loaded", price: 350 },
      { name: "Cheese", price: 300 },
      { name: "None", price: 0 }
    ]
  },
  {
    category: "Beverage", icon: "🥤",
    options: [
      { name: "Pepsi", price: 100 },
      { name: "Juice", price: 200 },
      { name: "Shake", price: 300 },
      { name: "None", price: 0 }
    ]
  },
  {
    category: "Dessert", icon: "🍨",
    options: [
      { name: "Ice Cream", price: 250 },
      { name: "Brownie", price: 300 },
      { name: "Cake", price: 350 },
      { name: "None", price: 0 }
    ]
  },
  {
    category: "Sauce", icon: "🥫",
    options: [
      { name: "Garlic", price: 50 },
      { name: "Mayo", price: 40 },
      { name: "BBQ", price: 60 },
      { name: "None", price: 0 }
    ]
  }
];

/* ---------- 2. Business rules (kept in one place so they are easy to change) ---------- */
const DISCOUNT_TIERS = [            // checked from highest to lowest
  { min: 4000, rate: 0.15 },
  { min: 2000, rate: 0.10 }
];
const DELIVERY_CHARGE = 200;        // per order, Home Delivery only
const MIN_MEALS = 1;
const MAX_MEALS = 10;

/* ---------- 3. Helpers ---------- */
const formatPKR = (amount) => "Rs. " + amount.toLocaleString("en-US");

const escapeHTML = (text) =>
  String(text).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));

/* Returns the selected option object for a category index (or null) */
function getSelectedOption(categoryIndex) {
  const checked = document.querySelector(`input[name="cat-${categoryIndex}"]:checked`);
  return checked ? MENU[categoryIndex].options[Number(checked.value)] : null;
}

/* Sum of the selected item prices for ONE meal */
function getPricePerMeal() {
  let total = 0;
  for (let i = 0; i < MENU.length; i++) {
    const option = getSelectedOption(i);
    if (option) total += option.price;
  }
  return total;
}

/* Reads and validates the quantity; returns a number or NaN */
function readQuantity() {
  const raw = qtyInput.value.trim();
  const value = Number(raw);
  const valid = raw !== "" && Number.isInteger(value) && value >= MIN_MEALS && value <= MAX_MEALS;
  qtyInput.classList.toggle("is-invalid", !valid);
  return valid ? value : NaN;
}

/* Discount rate for a subtotal, using the tier table */
function getDiscountRate(subtotal) {
  for (const tier of DISCOUNT_TIERS) {
    if (subtotal >= tier.min) return tier.rate;
  }
  return 0;
}

/* Final Bill = Subtotal - Discount + Delivery */
function calculateBill(subtotal, orderType) {
  const discountRate = getDiscountRate(subtotal);
  const discount = Math.round(subtotal * discountRate);
  const delivery = orderType === "Home Delivery" ? DELIVERY_CHARGE : 0;
  return {
    subtotal,
    discountRate,
    discount,
    delivery,
    finalAmount: subtotal - discount + delivery
  };
}

/* ---------- 4. DOM references ---------- */
const customerForm = document.getElementById("customerForm");
const nameInput = document.getElementById("customerName");
const contactInput = document.getElementById("contactNumber");
const typeSelect = document.getElementById("orderType");
const menuSection = document.getElementById("menuSection");
const menuContainer = document.getElementById("menuContainer");
const qtyInput = document.getElementById("mealQty");
const perMealEl = document.getElementById("perMeal");
const subtotalEl = document.getElementById("liveSubtotal");
const orderAlert = document.getElementById("orderAlert");
const placeOrderBtn = document.getElementById("placeOrderBtn");
const resetBtn = document.getElementById("resetBtn");
const modalEl = document.getElementById("orderModal");
const modalBody = document.getElementById("modalBody");
const modalFooter = document.getElementById("modalFooter");
const modalTitle = document.getElementById("orderModalLabel");
const confirmBtn = document.getElementById("confirmBtn");

let currentOrder = null;            // order currently shown in the modal

/* ---------- 5. Part A: customer validation ---------- */
function setFieldState(input, errorEl, message) {
  if (message) {
    input.classList.add("is-invalid");
    errorEl.textContent = message;
  } else {
    input.classList.remove("is-invalid");
  }
  return !message;
}

function validateCustomer() {
  const name = nameInput.value.trim();
  const contact = contactInput.value.replace(/[\s-]/g, "");

  let nameMsg = "";
  if (name === "") nameMsg = "Customer name is required.";
  else if (!/^[A-Za-z][A-Za-z .'-]{2,}$/.test(name)) nameMsg = "Enter a valid name (letters only, at least 3 characters).";

  let contactMsg = "";
  if (contact === "") contactMsg = "Contact number is required.";
  else if (!/^(03\d{9}|\+923\d{9})$/.test(contact)) contactMsg = "Enter a valid mobile number, e.g. 0300-1234567.";

  const typeMsg = typeSelect.value === "" ? "Please select an order type." : "";

  const okName = setFieldState(nameInput, document.getElementById("nameError"), nameMsg);
  const okContact = setFieldState(contactInput, document.getElementById("contactError"), contactMsg);
  const okType = setFieldState(typeSelect, document.getElementById("typeError"), typeMsg);

  if (!okName) nameInput.focus();
  else if (!okContact) contactInput.focus();
  else if (!okType) typeSelect.focus();

  return okName && okContact && okType;
}

/* Clear the red state as soon as the customer corrects a field */
[nameInput, contactInput, typeSelect].forEach((field) => {
  field.addEventListener("input", () => field.classList.remove("is-invalid"));
});

customerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validateCustomer()) return;
  menuSection.classList.remove("d-none");
  menuSection.scrollIntoView({ behavior: "smooth", block: "start" });
});

/* ---------- 6. Part B: build the menu dynamically ---------- */
function renderMenu() {
  menuContainer.innerHTML = "";

  MENU.forEach((cat, catIndex) => {
    const card = document.createElement("section");
    card.className = "qb-category";
    card.setAttribute("aria-labelledby", `cat-title-${catIndex}`);

    const head = document.createElement("div");
    head.className = "qb-category-head";
    head.innerHTML = `
      <div class="qb-category-icon" aria-hidden="true">${cat.icon}</div>
      <div>
        <h3 id="cat-title-${catIndex}">${escapeHTML(cat.category)}</h3>
        <small>Choose one</small>
      </div>`;

    const group = document.createElement("div");
    group.className = "qb-options";
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-labelledby", `cat-title-${catIndex}`);

    cat.options.forEach((opt, optIndex) => {
      const id = `cat-${catIndex}-opt-${optIndex}`;
      const isNone = opt.price === 0;

      const wrapper = document.createElement("div");
      wrapper.innerHTML = `
        <input type="radio" class="qb-option-input" name="cat-${catIndex}" id="${id}" value="${optIndex}" ${isNone ? "checked" : ""}>
        <label class="qb-option-tile" for="${id}">
          <span class="qb-option-name">${escapeHTML(opt.name)}</span>
          <span class="qb-option-price">${isNone ? "Rs. 0" : formatPKR(opt.price)}</span>
        </label>`;
      group.appendChild(wrapper);
    });

    card.appendChild(head);
    card.appendChild(group);
    menuContainer.appendChild(card);
  });
}

/* Live subtotal */
function updateSubtotal() {
  const perMeal = getPricePerMeal();
  const qty = readQuantity();
  perMealEl.textContent = formatPKR(perMeal);
  subtotalEl.textContent = Number.isNaN(qty) ? "—" : formatPKR(perMeal * qty);
  hideAlert();
}

function showAlert(message) {
  orderAlert.textContent = message;
  orderAlert.classList.remove("d-none");
}
function hideAlert() {
  orderAlert.classList.add("d-none");
}

menuContainer.addEventListener("change", updateSubtotal);
qtyInput.addEventListener("input", updateSubtotal);
qtyInput.addEventListener("change", updateSubtotal);

/* Reset menu selections and quantity (customer details are kept) */
function resetSelections() {
  MENU.forEach((cat, i) => {
    const noneIndex = cat.options.findIndex((o) => o.price === 0);
    const none = document.getElementById(`cat-${i}-opt-${noneIndex}`);
    if (none) none.checked = true;
  });
  qtyInput.value = 1;
  updateSubtotal();
}
resetBtn.addEventListener("click", resetSelections);

/* ---------- 7. Part C: place order ---------- */
function buildOrder() {
  const quantity = readQuantity();
  const items = [];

  MENU.forEach((cat, i) => {
    const option = getSelectedOption(i);
    if (option && option.price > 0) {
      items.push({ category: cat.category, name: option.name, unitPrice: option.price });
    }
  });

  const perMeal = items.reduce((sum, item) => sum + item.unitPrice, 0);
  const bill = calculateBill(perMeal * quantity, typeSelect.value);

  return {
    customer: nameInput.value.trim(),
    contact: contactInput.value.trim(),
    orderType: typeSelect.value,
    quantity,
    items,
    bill
  };
}

placeOrderBtn.addEventListener("click", () => {
  if (!validateCustomer()) {
    document.getElementById("top").scrollIntoView({ behavior: "smooth" });
    return;
  }
  if (Number.isNaN(readQuantity())) {
    showAlert(`Number of meals must be a whole number between ${MIN_MEALS} and ${MAX_MEALS}.`);
    qtyInput.focus();
    return;
  }
  if (getPricePerMeal() === 0) {
    showAlert("Please select at least one item. All categories are currently set to None.");
    return;
  }

  hideAlert();
  currentOrder = buildOrder();
  renderModal(currentOrder);
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
});

/* ---------- 8. Part D: dynamic order review modal ---------- */
function renderModal(order) {
  const { bill } = order;

  const rows = order.items.map((item, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHTML(item.category)}</td>
      <td>${escapeHTML(item.name)}</td>
      <td class="text-end">${item.unitPrice.toLocaleString("en-US")}</td>
      <td class="text-end">${(item.unitPrice * order.quantity).toLocaleString("en-US")}</td>
    </tr>`).join("");

  const discountLabel = bill.discountRate > 0
    ? `Discount (${Math.round(bill.discountRate * 100)}%)`
    : "Discount";
  const discountValue = bill.discount > 0 ? `−${bill.discount.toLocaleString("en-US")}` : "0";

  modalTitle.textContent = "Order Summary";
  modalBody.innerHTML = `
    <div class="qb-info-grid">
      <div class="qb-info"><span>Customer</span><strong>${escapeHTML(order.customer)}</strong></div>
      <div class="qb-info"><span>Contact</span><strong>${escapeHTML(order.contact)}</strong></div>
      <div class="qb-info"><span>Order Type</span><strong>${escapeHTML(order.orderType)}</strong></div>
      <div class="qb-info"><span>Meals</span><strong>${order.quantity}</strong></div>
    </div>

    <div class="table-responsive">
      <table class="table table-sm qb-table">
        <thead>
          <tr><th>#</th><th>Category</th><th>Selected Item</th><th class="text-end">Unit Price</th><th class="text-end">Total Price</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>

    <dl class="qb-bill">
      <div><dt>Subtotal</dt><dd>${bill.subtotal.toLocaleString("en-US")}</dd></div>
      <div class="qb-discount"><dt>${discountLabel}</dt><dd>${discountValue}</dd></div>
      <div><dt>Delivery Charges</dt><dd>${bill.delivery.toLocaleString("en-US")}</dd></div>
      <div class="qb-final"><dt>Final Payable Amount</dt><dd>${formatPKR(bill.finalAmount)}</dd></div>
    </dl>`;

  modalFooter.innerHTML = `
    <button type="button" class="btn qb-btn-ghost" id="modifyBtn" data-bs-dismiss="modal">Modify Order</button>
    <button type="button" class="btn qb-btn-primary" id="confirmBtn">Confirm Order</button>`;
  document.getElementById("confirmBtn").addEventListener("click", confirmOrder);
}

function confirmOrder() {
  const orderId = "QB-" + Math.floor(100000 + Math.random() * 900000);
  const eta = currentOrder.orderType === "Home Delivery" ? "30 – 45 minutes"
            : currentOrder.orderType === "Takeaway" ? "15 – 20 minutes"
            : "10 – 15 minutes";
  const readyText = currentOrder.orderType === "Dine-in" ? "Your meal will be served in" : "Your order will be ready in";

  modalTitle.textContent = "Order Confirmed";
  modalBody.innerHTML = `
    <div class="qb-success" role="status">
      <div class="qb-success-icon"><i class="bi bi-check-circle-fill"></i></div>
      <h3>Thank you, ${escapeHTML(currentOrder.customer)}!</h3>
      <p>Your order has been placed successfully.</p>
      <div class="qb-order-id">Order No. ${orderId}</div>
      <p class="mt-2">${readyText} <strong>${eta}</strong>.</p>
      <p>Amount payable: <strong>${formatPKR(currentOrder.bill.finalAmount)}</strong></p>
    </div>`;
  modalFooter.innerHTML = `
    <button type="button" class="btn qb-btn-primary" id="newOrderBtn" data-bs-dismiss="modal">Start New Order</button>`;
  document.getElementById("newOrderBtn").addEventListener("click", startNewOrder);
}

function startNewOrder() {
  resetSelections();
  customerForm.reset();
  [nameInput, contactInput, typeSelect].forEach((f) => f.classList.remove("is-invalid"));
  menuSection.classList.add("d-none");
  currentOrder = null;
  document.getElementById("top").scrollIntoView({ behavior: "smooth" });
}

/* ---------- 9. Initialise ---------- */
renderMenu();
updateSubtotal();
document.getElementById("year").textContent = new Date().getFullYear();

