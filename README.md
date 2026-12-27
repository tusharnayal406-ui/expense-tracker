# Expense Tracker

A simple browser-based expense tracker where you enter an item, its amount in rupees (`₹`), and a category to view your expense list and running total.

**Live demo:** https://tusharnayal406-ui.github.io/expense-tracker/

## Features

- Add expenses with an item name, amount in `₹` (supports decimals), and category (`Food`, `Travel`, `Grocery`, `Shopping`, `Bills`, `Other`)
- Input validation that rejects blank item names and amounts less than or equal to `0`
- Displays each expense with its category badge and shows a message when the list is empty
- Automatically calculates and formats the total amount in `₹` to two decimal places
- Displays a colorful spending-by-category donut chart (built with CSS `conic-gradient`, no libraries) with a legend showing matching emojis (`🍔 Food`, `🚗 Travel`, `🛒 Grocery`, `🛍️ Shopping`, `💡 Bills`, `📦 Other`), amounts, and percentages
- Adapts cleanly to narrow phone screens by stacking the donut chart above the legend
- Remove individual expenses with a confirmation popup before deleting
- Saves expenses in the browser's `localStorage` so they stay after refreshing the page
- Handles `localStorage` errors gracefully (shows a warning and still updates the screen if saving fails; falls back to an empty list if saved data cannot be read)
- Light / Dark mode toggle whose preference is saved in `localStorage`

## Tools Used

- HTML (`index.html`)
- CSS (`style.css`)
- JavaScript (`script.js`)
- Browser `localStorage`

No frameworks, libraries, or build tools are required.

## How to Run

1. Download or clone this project folder.
2. Open `index.html` in any web browser.

Or use the live version here: https://tusharnayal406-ui.github.io/expense-tracker/

> Note: Data is stored locally in your browser's `localStorage`, so clearing browser data or switching devices/browsers will not carry your saved expenses over.
