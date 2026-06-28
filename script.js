const STORAGE_KEY = 'budgetTrackerData';

const transactionForm = document.getElementById('transaction-form');
const formTitle = document.getElementById('tracker-form-title');
const itemNameInput = document.getElementById('item-name');
const amountInput = document.getElementById('amount');
const categorySelect = document.getElementById('category');
const typeSelect = document.getElementById('type');
const submitButton = transactionForm.querySelector('button[type="submit"]');
const totalIncomeElement = document.getElementById('total-income');
const totalExpensesElement = document.getElementById('total-expenses');
const remainingBalanceElement = document.getElementById('remaining-balance');
const transactionListElement = document.getElementById('transaction-list');

let transactions = [];
let currentEditId = null;

function loadTransactionsFromLocalStorage() {
  const storedValue = localStorage.getItem(STORAGE_KEY);
  if (!storedValue) return;

  try {
    const parsed = JSON.parse(storedValue);
    if (Array.isArray(parsed)) {
      transactions = parsed;
    }
  } catch (error) {
    console.warn('Unable to load transactions from localStorage', error);
  }
}

function saveTransactionsToLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function getTransactionDataFromForm() {
  return {
    itemName: itemNameInput.value.trim(),
    amount: parseFloat(amountInput.value),
    category: categorySelect.value,
    type: typeSelect.value,
  };
}

function enterEditMode(transaction) {
  currentEditId = transaction.id;
  itemNameInput.value = transaction.itemName;
  amountInput.value = transaction.amount;
  categorySelect.value = transaction.category;
  typeSelect.value = transaction.type;
  submitButton.textContent = 'Update Transaction';
  formTitle.textContent = 'Update Transaction';
}

function clearEditMode() {
  currentEditId = null;
  submitButton.textContent = 'Save Transaction';
  formTitle.textContent = 'Add Transaction';
  transactionForm.reset();
  itemNameInput.focus();
}

function calculateTotals() {
  return transactions.reduce(
    (totals, transaction) => {
      const amount = Number(transaction.amount) || 0;
      if (transaction.type === 'income') {
        totals.income += amount;
      } else {
        totals.expenses += amount;
      }
      return totals;
    },
    { income: 0, expenses: 0 }
  );
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 2,
  }).format(value);
}

function renderTransactionList() {
  transactionListElement.innerHTML = '';

  if (transactions.length === 0) {
    transactionListElement.innerHTML = '<li class="transaction-item"><span>No transactions yet.</span></li>';
    return;
  }

  transactions.slice().reverse().forEach((transaction) => {
    const item = document.createElement('li');
    item.className = 'transaction-item';

    item.innerHTML = `
      <div class="transaction-meta">
        <strong>${transaction.itemName}</strong>
        <span>${transaction.category} • ${transaction.type === 'income' ? 'Income' : 'Expense'}</span>
      </div>
      <div class="transaction-actions">
        <span class="badge">${formatCurrency(transaction.amount)}</span>
        <button class="action-button action-edit" type="button" data-id="${transaction.id}">Edit</button>
        <button class="action-button action-delete" type="button" data-id="${transaction.id}">Delete</button>
      </div>
    `;

    const editButton = item.querySelector('.action-edit');
    const deleteButton = item.querySelector('.action-delete');

    editButton.addEventListener('click', () => enterEditMode(transaction));
    deleteButton.addEventListener('click', () => removeTransaction(transaction.id));

    transactionListElement.appendChild(item);
  });
}

function updateDashboard() {
  const totals = calculateTotals();
  const balance = totals.income - totals.expenses;

  totalIncomeElement.textContent = formatCurrency(totals.income);
  totalExpensesElement.textContent = formatCurrency(totals.expenses);
  remainingBalanceElement.textContent = formatCurrency(balance);

  remainingBalanceElement.classList.toggle('text-danger', balance < 0);
}

function addNewTransaction(transactionData) {
  const transaction = {
    id: Date.now().toString(),
    ...transactionData,
    createdAt: new Date().toISOString(),
  };
  transactions.push(transaction);
}

function updateExistingTransaction(transactionId, transactionData) {
  const index = transactions.findIndex((transaction) => transaction.id === transactionId);
  if (index >= 0) {
    transactions[index] = {
      ...transactions[index],
      ...transactionData,
    };
  }
}

function removeTransaction(transactionId) {
  transactions = transactions.filter((transaction) => transaction.id !== transactionId);
  saveTransactionsToLocalStorage();
  renderTransactionList();
  updateDashboard();

  if (currentEditId === transactionId) {
    clearEditMode();
  }
}

function handleTransactionFormSubmit(event) {
  event.preventDefault();
  const transactionData = getTransactionDataFromForm();

  if (!transactionData.itemName || Number.isNaN(transactionData.amount)) {
    return;
  }

  if (currentEditId) {
    updateExistingTransaction(currentEditId, transactionData);
    clearEditMode();
  } else {
    addNewTransaction(transactionData);
  }

  saveTransactionsToLocalStorage();
  renderTransactionList();
  updateDashboard();
}

function initializeBudgetTracker() {
  loadTransactionsFromLocalStorage();
  renderTransactionList();
  updateDashboard();
  transactionForm.addEventListener('submit', handleTransactionFormSubmit);
}

initializeBudgetTracker();
