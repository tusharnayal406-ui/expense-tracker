// 1. Grab the HTML elements we need to read from or update
const expenseForm = document.getElementById("expense-form");
const itemInput = document.getElementById("item-input");
const amountInput = document.getElementById("amount-input");
const categoryInput = document.getElementById("category-input");
const errorMessage = document.getElementById("error-message");
const emptyMessage = document.getElementById("empty-message");
const expenseList = document.getElementById("expense-list");
const totalAmount = document.getElementById("total-amount");
const themeToggle = document.getElementById("theme-toggle");

// 2. Key name used to save and load expenses inside the browser's localStorage
const STORAGE_KEY = "expenses";

// Converts the expenses array into a JSON string and saves it in localStorage
function saveExpenses() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    // Clear any earlier save warning once saving succeeds
    errorMessage.textContent = "";
  } catch (error) {
    // If storage is full or blocked, show a warning so the app keeps working
    errorMessage.textContent = "Could not save changes. They may be lost after refresh.";
  }
}

// Reads saved expenses from localStorage (returns an empty array if nothing is saved)
function loadExpenses() {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);
    if (!savedData) {
      return [];
    }

    const parsedData = JSON.parse(savedData);
    if (Array.isArray(parsedData)) {
      return parsedData;
    }
    return [];
  } catch (error) {
    // If saved data is corrupted or unreadable, start with an empty list
    return [];
  }
}

// Load saved expenses when the page opens so they stay after a refresh
let expenses = loadExpenses();

// Gives each new expense a unique ID (starts above the highest saved ID to avoid duplicates)
let nextId = 1;
for (let i = 0; i < expenses.length; i++) {
  if (expenses[i].id >= nextId) {
    nextId = expenses[i].id + 1;
  }
}

// 3. Helper function to format a number as rupees with 2 decimal places (e.g. ₹50.00)
function formatCurrency(amount) {
  return "₹" + amount.toFixed(2);
}

// 4. Rebuilds the expense list and updates the total shown on the page
function renderExpenses() {
  // Clear the current list so we don't duplicate items
  expenseList.innerHTML = "";

  // Show the empty message only when there are no expenses
  if (expenses.length === 0) {
    emptyMessage.style.display = "block";
  } else {
    emptyMessage.style.display = "none";
  }

  // Keep track of the running total
  let total = 0;

  // Loop through every expense in our array and create a list row for it
  for (let i = 0; i < expenses.length; i++) {
    const expense = expenses[i];
    total = total + expense.amount;

    // Create the <li> row
    const listItem = document.createElement("li");
    listItem.className = "expense-item";

    // Create a container for the item name and category label on the left
    const leftGroup = document.createElement("div");
    leftGroup.className = "expense-left";

    // Create a <span> for the item name (textContent keeps user text safe from HTML injection)
    const nameSpan = document.createElement("span");
    nameSpan.className = "expense-name";
    nameSpan.textContent = expense.name;

    // Create a small label showing the selected category
    const categorySpan = document.createElement("span");
    categorySpan.className = "expense-category";
    categorySpan.textContent = expense.category;

    // Create a container for the amount and Remove button on the right
    const rightGroup = document.createElement("div");
    rightGroup.className = "expense-right";

    // Create a <span> for the formatted amount
    const amountSpan = document.createElement("span");
    amountSpan.className = "expense-amount";
    amountSpan.textContent = formatCurrency(expense.amount);

    // Create the Remove button for this row
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-button";
    removeButton.textContent = "Remove";

    // When clicked, remove only this expense using its unique ID
    removeButton.addEventListener("click", function () {
      removeExpense(expense.id);
    });

    // Put the item name and category inside leftGroup, and amount and button inside rightGroup
    leftGroup.appendChild(nameSpan);
    leftGroup.appendChild(categorySpan);
    rightGroup.appendChild(amountSpan);
    rightGroup.appendChild(removeButton);
    listItem.appendChild(leftGroup);
    listItem.appendChild(rightGroup);

    // Add the finished row to the <ul> on the page
    expenseList.appendChild(listItem);
  }

  // Update the total text at the bottom of the card
  totalAmount.textContent = formatCurrency(total);
}

// 5. Removes an expense by keeping every item whose ID does NOT match
function removeExpense(idToRemove) {
  // Find the expense so we can show its name in the confirmation popup
  const expenseToRemove = expenses.find(function (expense) {
    return expense.id === idToRemove;
  });

  // Ask the user to confirm before deleting (Cancel stops here)
  const promptText = expenseToRemove
    ? 'Remove "' + expenseToRemove.name + '"?'
    : "Remove this expense?";
  if (!confirm(promptText)) {
    return;
  }

  expenses = expenses.filter(function (expense) {
    return expense.id !== idToRemove;
  });

  // Save the updated list to localStorage
  saveExpenses();

  // Refresh the list and total after removing
  renderExpenses();
}

// 6. Runs whenever the user clicks "Add Expense" or presses Enter in the form
expenseForm.addEventListener("submit", function (event) {
  // Stop the browser from reloading the page (the default form behavior)
  event.preventDefault();

  // Read the values from the inputs and dropdown
  const name = itemInput.value.trim();
  const amount = Number(amountInput.value);
  const category = categoryInput.value;

  // Check that the item name is not blank (like only spaces)
  if (name === "") {
    errorMessage.textContent = "Please enter an item name.";
    itemInput.focus();
    return;
  }

  // Check that the amount is a valid positive number
  if (!Number.isFinite(amount) || amount <= 0) {
    errorMessage.textContent = "Please enter an amount greater than 0.";
    amountInput.focus();
    return;
  }

  // Clear any old error message
  errorMessage.textContent = "";

  // Add the new expense object to our array
  expenses.push({
    id: nextId,
    name: name,
    amount: amount,
    category: category,
  });
  nextId = nextId + 1;

  // Save the updated list to localStorage
  saveExpenses();

  // Update the screen to show the new item and new total
  renderExpenses();

  // Clear the input boxes and put the cursor back in the item field
  expenseForm.reset();
  itemInput.focus();
});

// 7. Run once when the page loads so saved expenses (or the empty state) and total display right away
renderExpenses();

// 8. Dark mode toggle (saved separately in localStorage so it stays after refresh)
const THEME_KEY = "theme";

// Switches the dark-mode CSS class on <body> and updates the button label
function applyTheme(isDark) {
  document.body.classList.toggle("dark-mode", isDark);
  themeToggle.textContent = isDark ? "Light Mode" : "Dark Mode";
}

// Load the saved theme when the page opens (defaulting to light mode if unavailable)
let isDarkMode = false;
try {
  isDarkMode = localStorage.getItem(THEME_KEY) === "dark";
} catch (error) {
  isDarkMode = false;
}
applyTheme(isDarkMode);

// Toggle dark mode and save the choice whenever the button is clicked
themeToggle.addEventListener("click", function () {
  isDarkMode = !isDarkMode;
  applyTheme(isDarkMode);
  try {
    localStorage.setItem(THEME_KEY, isDarkMode ? "dark" : "light");
  } catch (error) {
    // If storage is unavailable, the theme still switches for the current visit
  }
});
