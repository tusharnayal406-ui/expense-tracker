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
const chartLayout = document.getElementById("chart-layout");
const donutChart = document.getElementById("donut-chart");
const barChart = document.getElementById("bar-chart");
const columnChart = document.getElementById("column-chart");
const chartTotal = document.getElementById("chart-total");
const chartLegend = document.getElementById("chart-legend");
const chartTypeSelect = document.getElementById("chart-type-select");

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

// Matching emoji and slice color for each category in the dropdown
const CATEGORY_STYLE = {
  Food: { emoji: "🍔", color: "#f97316" },
  Travel: { emoji: "🚗", color: "#3b82f6" },
  Grocery: { emoji: "🛒", color: "#22c55e" },
  Shopping: { emoji: "🛍️", color: "#ec4899" },
  Bills: { emoji: "💡", color: "#eab308" },
  Other: { emoji: "📦", color: "#8b5cf6" },
};

// Fallback look if an older saved expense uses a category not listed above
const DEFAULT_CATEGORY_STYLE = { emoji: "📦", color: "#64748b" };

// Chart type preference saved in localStorage ("donut", "pie", "bar", or "column")
const CHART_TYPE_KEY = "chartType";
const VALID_CHART_TYPES = ["donut", "pie", "bar", "column"];
let currentChartType = "donut";
try {
  const savedChartType = localStorage.getItem(CHART_TYPE_KEY);
  if (VALID_CHART_TYPES.indexOf(savedChartType) !== -1) {
    currentChartType = savedChartType;
  }
} catch (error) {
  currentChartType = "donut";
}

// Remember the latest total so switching chart types can redraw without rebuilding the list
let currentTotal = 0;

// Draws the active chart (Donut, Pie, Bar, or Column) and rebuilds the shared legend
function renderChart(total) {
  currentTotal = total;

  // Always show the current total inside the center of the donut
  chartTotal.textContent = formatCurrency(total);

  // Clear old legend items and bar/column elements before rebuilding
  chartLegend.innerHTML = "";
  barChart.innerHTML = "";
  columnChart.innerHTML = "";

  // Toggle which chart container is visible for the selected type
  const isCircular = currentChartType === "donut" || currentChartType === "pie";
  chartLayout.classList.toggle("vertical-mode", !isCircular);
  donutChart.hidden = !isCircular;
  donutChart.classList.toggle("pie-mode", currentChartType === "pie");
  barChart.hidden = currentChartType !== "bar" || total <= 0;
  columnChart.hidden = currentChartType !== "column" || total <= 0;

  // If there is no spending yet, clear the gradient so CSS shows the empty grey ring
  if (total <= 0) {
    donutChart.style.background = "";
    const emptyItem = document.createElement("li");
    emptyItem.className = "chart-empty";
    emptyItem.textContent = "Add an expense to see the chart.";
    chartLegend.appendChild(emptyItem);
    return;
  }

  // Add up the spending for each category
  const totalsByCategory = {};
  for (let i = 0; i < expenses.length; i++) {
    const category = expenses[i].category;
    if (!totalsByCategory[category]) {
      totalsByCategory[category] = 0;
    }
    totalsByCategory[category] = totalsByCategory[category] + expenses[i].amount;
  }

  // Keep known categories in dropdown order, followed by any older custom ones
  const orderedCategories = Object.keys(CATEGORY_STYLE).concat(
    Object.keys(totalsByCategory).filter(function (category) {
      return !CATEGORY_STYLE[category];
    })
  );

  // Keep only categories that have spending greater than 0
  const activeCategories = orderedCategories.filter(function (category) {
    return totalsByCategory[category] > 0;
  });

  // Build gradient stops like: "#f97316 0% 40%, #3b82f6 40% 100%"
  const gradientSlices = [];
  let currentPercent = 0;

  for (let i = 0; i < activeCategories.length; i++) {
    const category = activeCategories[i];
    const amount = totalsByCategory[category];
    const style = CATEGORY_STYLE[category] || DEFAULT_CATEGORY_STYLE;
    const sharePercent = (amount / total) * 100;
    const roundedPercent = Math.round(sharePercent);

    // Make the very last slice end at exactly 100% to avoid any rounding gap
    const endPercent =
      i === activeCategories.length - 1 ? 100 : currentPercent + sharePercent;

    gradientSlices.push(
      style.color + " " + currentPercent + "% " + endPercent + "%"
    );
    currentPercent = endPercent;

    // Build one horizontal bar row for "Bar" mode
    if (currentChartType === "bar") {
      const barRow = document.createElement("div");
      barRow.className = "bar-row";

      const emojiSpan = document.createElement("span");
      emojiSpan.className = "bar-emoji";
      emojiSpan.textContent = style.emoji;

      const track = document.createElement("div");
      track.className = "bar-track";

      const fill = document.createElement("div");
      fill.className = "bar-fill";
      fill.style.width = sharePercent + "%";
      fill.style.backgroundColor = style.color;

      const percentSpan = document.createElement("span");
      percentSpan.className = "bar-percent";
      percentSpan.textContent = roundedPercent + "%";

      track.appendChild(fill);
      barRow.appendChild(emojiSpan);
      barRow.appendChild(track);
      barRow.appendChild(percentSpan);
      barChart.appendChild(barRow);
    }

    // Build one vertical column for "Column" mode
    if (currentChartType === "column") {
      const colItem = document.createElement("div");
      colItem.className = "column-item";

      const percentSpan = document.createElement("span");
      percentSpan.className = "column-percent";
      percentSpan.textContent = roundedPercent + "%";

      const track = document.createElement("div");
      track.className = "column-track";

      const fill = document.createElement("div");
      fill.className = "column-fill";
      fill.style.height = sharePercent + "%";
      fill.style.backgroundColor = style.color;

      const emojiSpan = document.createElement("span");
      emojiSpan.className = "column-emoji";
      emojiSpan.textContent = style.emoji;

      track.appendChild(fill);
      colItem.appendChild(percentSpan);
      colItem.appendChild(track);
      colItem.appendChild(emojiSpan);
      columnChart.appendChild(colItem);
    }

    // Build one shared legend row: [dot] [emoji Category]   [₹amount (XX%)]
    const legendItem = document.createElement("li");
    legendItem.className = "legend-item";

    const labelSpan = document.createElement("span");
    labelSpan.className = "legend-label";

    const dotSpan = document.createElement("span");
    dotSpan.className = "legend-dot";
    dotSpan.style.backgroundColor = style.color;

    const textSpan = document.createElement("span");
    textSpan.textContent = style.emoji + " " + category;

    const valueSpan = document.createElement("span");
    valueSpan.className = "legend-value";
    valueSpan.textContent =
      formatCurrency(amount) + " (" + roundedPercent + "%)";

    labelSpan.appendChild(dotSpan);
    labelSpan.appendChild(textSpan);
    legendItem.appendChild(labelSpan);
    legendItem.appendChild(valueSpan);
    chartLegend.appendChild(legendItem);
  }

  // Apply the conic-gradient so the browser draws all slices around the circle
  donutChart.style.background =
    "conic-gradient(" + gradientSlices.join(", ") + ")";
}

// Switch chart type, save the choice, and redraw whenever the dropdown changes
chartTypeSelect.addEventListener("change", function () {
  const selectedType = chartTypeSelect.value;
  if (VALID_CHART_TYPES.indexOf(selectedType) === -1) {
    return;
  }
  currentChartType = selectedType;
  try {
    localStorage.setItem(CHART_TYPE_KEY, currentChartType);
  } catch (error) {
    // If storage is unavailable, switching still works for this session
  }
  renderChart(currentTotal);
});

// Show the saved (or default) chart type in the dropdown before the first render
chartTypeSelect.value = currentChartType;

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

  // Redraw the spending-by-category donut chart to match the updated list
  renderChart(total);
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
