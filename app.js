/**
 * Library Management System - Frontend Application
 * Data stored in localStorage; data models: book, member, issue_record
 */

const STORAGE_KEYS = { books: 'lms_books', members: 'lms_members', issues: 'lms_issues' };
const ITEMS_PER_PAGE = 5;
const RECENT_ACTIVITIES_LIMIT = 10;

// ---------- Data helpers ----------
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function getBooks() {
  const raw = localStorage.getItem(STORAGE_KEYS.books);
  return raw ? JSON.parse(raw) : [];
}

function setBooks(books) {
  localStorage.setItem(STORAGE_KEYS.books, JSON.stringify(books));
}

function getMembers() {
  const raw = localStorage.getItem(STORAGE_KEYS.members);
  return raw ? JSON.parse(raw) : [];
}

function setMembers(members) {
  localStorage.setItem(STORAGE_KEYS.members, JSON.stringify(members));
}

function getIssues() {
  const raw = localStorage.getItem(STORAGE_KEYS.issues);
  return raw ? JSON.parse(raw) : [];
}

function setIssues(issues) {
  localStorage.setItem(STORAGE_KEYS.issues, JSON.stringify(issues));
}

function seedDataIfEmpty() {
  if (getBooks().length > 0) return;
  const books = [
    { id: uid(), title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'Fiction', isbn: '978-0-7432-7356-5', status: 'available' },
    { id: uid(), title: 'To Kill a Mockingbird', author: 'Harper Lee', category: 'Fiction', isbn: '978-0-06-112008-4', status: 'available' },
    { id: uid(), title: 'Clean Code', author: 'Robert C. Martin', category: 'Technology', isbn: '978-0-13-235088-4', status: 'available' },
    { id: uid(), title: '1984', author: 'George Orwell', category: 'Fiction', isbn: '978-0-452-28423-4', status: 'available' },
    { id: uid(), title: 'Introduction to Algorithms', author: 'CLRS', category: 'Technology', isbn: '978-0-262-03384-8', status: 'available' },
  ];
  const members = [
    { id: uid(), name: 'Alice Johnson', email: 'alice@example.com', phone: '555-0101', membership_date: '2024-01-15' },
    { id: uid(), name: 'Bob Smith', email: 'bob@example.com', phone: '555-0102', membership_date: '2024-02-20' },
  ];
  setBooks(books);
  setMembers(members);
}

// ---------- Toast ----------
function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  el.setAttribute('role', 'alert');
  container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// ---------- Modal ----------
const modal = {
  overlay: null,
  titleEl: null,
  bodyEl: null,

  init() {
    this.overlay = document.getElementById('modal-overlay');
    this.titleEl = document.getElementById('modal-title');
    this.bodyEl = document.getElementById('modal-body');
    document.getElementById('modal-close').addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.close(); });
    document.querySelectorAll('[data-dismiss="modal"]').forEach(btn => {
      btn.addEventListener('click', () => this.close());
    });
  },

  open(title, bodyContent) {
    this.titleEl.textContent = title;
    this.bodyEl.innerHTML = '';
    if (typeof bodyContent === 'string') this.bodyEl.innerHTML = bodyContent;
    else if (bodyContent) this.bodyEl.appendChild(bodyContent);
    this.overlay.setAttribute('aria-hidden', 'false');
  },

  close() {
    this.overlay.setAttribute('aria-hidden', 'true');
  },
};

// ---------- Navigation ----------
const pageTitles = {
  dashboard: 'Dashboard',
  books: 'Book Catalog',
  issues: 'Issue Records',
  members: 'Members',
  'member-detail': 'Member Profile',
};

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const pageEl = document.getElementById(`page-${pageId}`);
  const navLink = document.querySelector(`.nav-link[data-page="${pageId === 'member-detail' ? 'members' : pageId}"]`);
  if (pageEl) pageEl.classList.add('active');
  if (navLink) navLink.classList.add('active');
  document.querySelector('.page-title').textContent = pageTitles[pageId] || pageId;
  if (pageId === 'dashboard') renderDashboard();
  else if (pageId === 'books') renderBooks();
  else if (pageId === 'issues') renderIssues();
  else if (pageId === 'members') renderMembers();
}

// ---------- Dashboard ----------
function renderDashboard() {
  const books = getBooks();
  const members = getMembers();
  const issues = getIssues();
  const issuedCount = issues.filter(i => i.status === 'issued').length;
  const availableCount = books.filter(b => b.status === 'available').length;

  document.getElementById('stat-total-books').textContent = books.length;
  document.getElementById('stat-total-members').textContent = members.length;
  document.getElementById('stat-issued').textContent = issuedCount;
  document.getElementById('stat-available').textContent = availableCount;

  const recent = issues
    .sort((a, b) => new Date(b.issue_date) - new Date(a.issue_date))
    .slice(0, RECENT_ACTIVITIES_LIMIT);
  const tbody = document.getElementById('recent-activities');
  if (recent.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-row">No recent activities</td></tr>';
    return;
  }
  tbody.innerHTML = recent.map(ir => {
    const book = books.find(b => b.id === ir.book_id);
    const member = members.find(m => m.id === ir.member_id);
    const statusClass = ir.status === 'returned' ? 'status-returned' : 'status-issued';
    return `<tr>
      <td>${book ? book.title : '—'}</td>
      <td>${member ? member.name : '—'}</td>
      <td>${formatDate(ir.issue_date)}</td>
      <td>${formatDate(ir.due_date)}</td>
      <td><span class="status-badge ${statusClass}">${ir.status}</span></td>
    </tr>`;
  }).join('');
}

function formatDate(str) {
  if (!str) return '—';
  const d = new Date(str);
  return isNaN(d.getTime()) ? str : d.toLocaleDateString();
}

// ---------- Books ----------
let bookPage = 1;
let bookSearchQuery = '';
let bookCategoryFilter = '';

function getFilteredBooks() {
  let list = getBooks();
  if (bookSearchQuery.trim()) {
    const q = bookSearchQuery.trim().toLowerCase();
    list = list.filter(b =>
      b.title.toLowerCase().includes(q) ||
      (b.author && b.author.toLowerCase().includes(q)) ||
      (b.category && b.category.toLowerCase().includes(q))
    );
  }
  if (bookCategoryFilter) list = list.filter(b => b.category === bookCategoryFilter);
  return list;
}

function renderBooks() {
  const filtered = getFilteredBooks();
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  bookPage = Math.min(bookPage, totalPages);
  const start = (bookPage - 1) * ITEMS_PER_PAGE;
  const pageData = filtered.slice(start, start + ITEMS_PER_PAGE);

  const tbody = document.getElementById('book-list');
  if (pageData.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-row">No books found</td></tr>';
  } else {
    tbody.innerHTML = pageData.map(b => `
      <tr>
        <td>${escapeHtml(b.title)}</td>
        <td>${escapeHtml(b.author || '—')}</td>
        <td>${escapeHtml(b.category || '—')}</td>
        <td>${escapeHtml(b.isbn || '—')}</td>
        <td><span class="status-badge status-${b.status}">${b.status}</span></td>
        <td class="actions-cell">
          <button type="button" class="btn btn-ghost btn-sm" data-edit-book="${b.id}">Edit</button>
          <button type="button" class="btn btn-ghost btn-sm" data-delete-book="${b.id}">Delete</button>
        </td>
      </tr>
    `).join('');
    tbody.querySelectorAll('[data-edit-book]').forEach(btn => {
      btn.addEventListener('click', () => openEditBook(btn.dataset.editBook));
    });
    tbody.querySelectorAll('[data-delete-book]').forEach(btn => {
      btn.addEventListener('click', () => confirmDeleteBook(btn.dataset.deleteBook));
    });
  }

  renderPagination('book-pagination', bookPage, totalPages, (p) => { bookPage = p; renderBooks(); });
  fillCategoryFilter();
}

function fillCategoryFilter() {
  const select = document.getElementById('book-category-filter');
  const categories = [...new Set(getBooks().map(b => b.category).filter(Boolean))].sort();
  const first = select.querySelector('option');
  select.innerHTML = '';
  if (first) select.appendChild(first);
  categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  });
  select.value = bookCategoryFilter;
}

function openAddBook() {
  modal.open('Add Book', document.getElementById('form-book').content.cloneNode(true));
  document.getElementById('book-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateBookForm()) return;
    const books = getBooks();
    books.push({
      id: uid(),
      title: document.getElementById('book-title').value.trim(),
      author: document.getElementById('book-author').value.trim(),
      category: document.getElementById('book-category').value.trim(),
      isbn: document.getElementById('book-isbn').value.trim(),
      status: 'available',
    });
    setBooks(books);
    modal.close();
    toast('Book added successfully', 'success');
    renderBooks();
    renderDashboard();
  });
  fillCategoryDatalist();
}

function openEditBook(id) {
  const books = getBooks();
  const book = books.find(b => b.id === id);
  if (!book) return;
  modal.open('Edit Book', document.getElementById('form-book').content.cloneNode(true));
  document.getElementById('book-title').value = book.title;
  document.getElementById('book-author').value = book.author;
  document.getElementById('book-category').value = book.category;
  document.getElementById('book-isbn').value = book.isbn || '';
  document.getElementById('book-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateBookForm()) return;
    const idx = books.findIndex(b => b.id === id);
    if (idx === -1) return;
    books[idx] = { ...books[idx], title: document.getElementById('book-title').value.trim(), author: document.getElementById('book-author').value.trim(), category: document.getElementById('book-category').value.trim(), isbn: document.getElementById('book-isbn').value.trim() };
    setBooks(books);
    modal.close();
    toast('Book updated successfully', 'success');
    renderBooks();
    renderDashboard();
  });
  fillCategoryDatalist();
}

function validateBookForm() {
  const title = document.getElementById('book-title');
  const author = document.getElementById('book-author');
  const category = document.getElementById('book-category');
  const isbn = document.getElementById('book-isbn');
  let valid = true;
  ['err-book-title', 'err-book-author', 'err-book-category', 'err-book-isbn'].forEach(id => { document.getElementById(id).textContent = ''; });
  [title, author, category, isbn].forEach(i => i.classList.remove('error'));
  if (!title.value.trim()) { document.getElementById('err-book-title').textContent = 'Title is required'; title.classList.add('error'); valid = false; }
  if (!author.value.trim()) { document.getElementById('err-book-author').textContent = 'Author is required'; author.classList.add('error'); valid = false; }
  if (!category.value.trim()) { document.getElementById('err-book-category').textContent = 'Category is required'; category.classList.add('error'); valid = false; }
  if (!isbn.value.trim()) { document.getElementById('err-book-isbn').textContent = 'ISBN is required'; isbn.classList.add('error'); valid = false; }
  return valid;
}

function fillCategoryDatalist() {
  const list = document.getElementById('category-list');
  if (!list) return;
  list.innerHTML = '';
  [...new Set(getBooks().map(b => b.category).filter(Boolean))].sort().forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    list.appendChild(opt);
  });
}

function confirmDeleteBook(id) {
  const books = getBooks();
  const book = books.find(b => b.id === id);
  if (!book) return;
  const issues = getIssues().filter(i => i.book_id === id && i.status === 'issued');
  if (issues.length > 0) {
    toast('Cannot delete: book is currently issued', 'error');
    return;
  }
  const tpl = document.getElementById('confirm-delete').content.cloneNode(true);
  tpl.querySelector('#confirm-message').textContent = `Delete "${book.title}"? This cannot be undone.`;
  modal.open('Delete Book', tpl);
  document.getElementById('confirm-delete-btn').addEventListener('click', () => {
    setBooks(books.filter(b => b.id !== id));
    modal.close();
    toast('Book deleted', 'success');
    renderBooks();
    renderDashboard();
  });
}

// ---------- Issue records ----------
let issuePage = 1;

function renderIssues() {
  const issues = getIssues().sort((a, b) => new Date(b.issue_date) - new Date(a.issue_date));
  const books = getBooks();
  const members = getMembers();
  const totalPages = Math.max(1, Math.ceil(issues.length / ITEMS_PER_PAGE));
  issuePage = Math.min(issuePage, totalPages);
  const start = (issuePage - 1) * ITEMS_PER_PAGE;
  const pageData = issues.slice(start, start + ITEMS_PER_PAGE);

  const tbody = document.getElementById('issue-list');
  if (pageData.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-row">No issue records</td></tr>';
  } else {
    tbody.innerHTML = pageData.map(ir => {
      const book = books.find(b => b.id === ir.book_id);
      const member = members.find(m => m.id === ir.member_id);
      const statusClass = ir.status === 'returned' ? 'status-returned' : 'status-issued';
      const returnBtn = ir.status === 'issued' ? `<button type="button" class="btn btn-primary btn-sm" data-return-issue="${ir.id}">Return</button>` : '';
      return `<tr>
        <td>${book ? escapeHtml(book.title) : '—'}</td>
        <td>${member ? escapeHtml(member.name) : '—'}</td>
        <td>${formatDate(ir.issue_date)}</td>
        <td>${formatDate(ir.due_date)}</td>
        <td>${ir.return_date ? formatDate(ir.return_date) : '—'}</td>
        <td><span class="status-badge ${statusClass}">${ir.status}</span></td>
        <td class="actions-cell">${returnBtn}</td>
      </tr>`;
    }).join('');
    tbody.querySelectorAll('[data-return-issue]').forEach(btn => {
      btn.addEventListener('click', () => returnBook(btn.dataset.returnIssue));
    });
  }
  renderPagination('issue-pagination', issuePage, totalPages, (p) => { issuePage = p; renderIssues(); });
}

function openIssueBook() {
  const books = getBooks().filter(b => b.status === 'available');
  const members = getMembers();
  if (books.length === 0) { toast('No books available to issue', 'error'); return; }
  if (members.length === 0) { toast('Add at least one member first', 'error'); return; }
  const tpl = document.getElementById('form-issue').content.cloneNode(true);
  const bookSelect = tpl.querySelector('#issue-book');
  const memberSelect = tpl.querySelector('#issue-member');
  books.forEach(b => { const o = document.createElement('option'); o.value = b.id; o.textContent = `${b.title} (${b.author})`; bookSelect.appendChild(o); });
  members.forEach(m => { const o = document.createElement('option'); o.value = m.id; o.textContent = `${m.name} (${m.email})`; memberSelect.appendChild(o); });
  const due = new Date();
  due.setDate(due.getDate() + 14);
  tpl.querySelector('#issue-due').value = due.toISOString().slice(0, 10);
  modal.open('Issue Book', tpl);
  tpl.querySelector('#issue-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const bookId = bookSelect.value;
    const memberId = memberSelect.value;
    const dueDate = tpl.querySelector('#issue-due').value;
    if (!bookId || !memberId || !dueDate) { toast('Please fill all fields', 'error'); return; }
    const issues = getIssues();
    const booksList = getBooks();
    issues.push({ id: uid(), book_id: bookId, member_id: memberId, issue_date: new Date().toISOString().slice(0, 10), due_date: dueDate, return_date: null, status: 'issued' });
    setIssues(issues);
    const bi = booksList.findIndex(b => b.id === bookId);
    if (bi !== -1) { booksList[bi].status = 'issued'; setBooks(booksList); }
    modal.close();
    toast('Book issued successfully', 'success');
    renderIssues();
    renderDashboard();
    renderBooks();
  });
}

function returnBook(issueId) {
  const issues = getIssues();
  const ir = issues.find(i => i.id === issueId);
  if (!ir || ir.status === 'returned') return;
  const idx = issues.findIndex(i => i.id === issueId);
  const returnDate = new Date().toISOString().slice(0, 10);
  issues[idx] = { ...issues[idx], return_date: returnDate, status: 'returned' };
  setIssues(issues);
  const books = getBooks();
  const bi = books.findIndex(b => b.id === ir.book_id);
  if (bi !== -1) { books[bi].status = 'available'; setBooks(books); }
  toast('Book returned successfully', 'success');
  renderIssues();
  renderDashboard();
  renderBooks();
}

// ---------- Members ----------
let memberPage = 1;
let currentMemberDetailId = null;

function renderMembers() {
  const members = getMembers();
  const totalPages = Math.max(1, Math.ceil(members.length / ITEMS_PER_PAGE));
  memberPage = Math.min(memberPage, totalPages);
  const start = (memberPage - 1) * ITEMS_PER_PAGE;
  const pageData = members.slice(start, start + ITEMS_PER_PAGE);

  const tbody = document.getElementById('member-list');
  if (pageData.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-row">No members yet</td></tr>';
  } else {
    tbody.innerHTML = pageData.map(m => `
      <tr>
        <td>${escapeHtml(m.name)}</td>
        <td>${escapeHtml(m.email || '—')}</td>
        <td>${escapeHtml(m.phone || '—')}</td>
        <td>${formatDate(m.membership_date)}</td>
        <td class="actions-cell">
          <button type="button" class="btn btn-ghost btn-sm" data-view-member="${m.id}">View</button>
          <button type="button" class="btn btn-ghost btn-sm" data-edit-member="${m.id}">Edit</button>
          <button type="button" class="btn btn-ghost btn-sm" data-delete-member="${m.id}">Delete</button>
        </td>
      </tr>
    `).join('');
    tbody.querySelectorAll('[data-view-member]').forEach(btn => btn.addEventListener('click', () => showMemberDetail(btn.dataset.viewMember)));
    tbody.querySelectorAll('[data-edit-member]').forEach(btn => btn.addEventListener('click', () => openEditMember(btn.dataset.editMember)));
    tbody.querySelectorAll('[data-delete-member]').forEach(btn => btn.addEventListener('click', () => confirmDeleteMember(btn.dataset.deleteMember)));
  }
  renderPagination('member-pagination', memberPage, totalPages, (p) => { memberPage = p; renderMembers(); });
}

function showMemberDetail(id) {
  currentMemberDetailId = id;
  const members = getMembers();
  const member = members.find(m => m.id === id);
  if (!member) return;
  document.getElementById('member-detail-name').textContent = member.name;
  document.getElementById('member-detail-info').innerHTML = `
    <div class="card"><span class="card-label">Email</span><span class="card-value" style="font-size:1rem;">${escapeHtml(member.email || '—')}</span></div>
    <div class="card"><span class="card-label">Phone</span><span class="card-value" style="font-size:1rem;">${escapeHtml(member.phone || '—')}</span></div>
    <div class="card"><span class="card-label">Membership Date</span><span class="card-value" style="font-size:1rem;">${formatDate(member.membership_date)}</span></div>
  `;
  const issues = getIssues().filter(i => i.member_id === id);
  const books = getBooks();
  const tbody = document.getElementById('member-issued-books');
  if (issues.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-row">No books issued</td></tr>';
  } else {
    tbody.innerHTML = issues.map(ir => {
      const book = books.find(b => b.id === ir.book_id);
      const statusClass = ir.status === 'returned' ? 'status-returned' : 'status-issued';
      return `<tr><td>${book ? escapeHtml(book.title) : '—'}</td><td>${formatDate(ir.issue_date)}</td><td>${formatDate(ir.due_date)}</td><td><span class="status-badge ${statusClass}">${ir.status}</span></td></tr>`;
    }).join('');
  }
  showPage('member-detail');
}

function openAddMember() {
  modal.open('Add Member', document.getElementById('form-member').content.cloneNode(true));
  const form = document.getElementById('member-form');
  form.querySelector('#member-date').value = new Date().toISOString().slice(0, 10);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateMemberForm()) return;
    const members = getMembers();
    members.push({
      id: uid(),
      name: document.getElementById('member-name').value.trim(),
      email: document.getElementById('member-email').value.trim(),
      phone: document.getElementById('member-phone').value.trim() || '',
      membership_date: document.getElementById('member-date').value,
    });
    setMembers(members);
    modal.close();
    toast('Member added successfully', 'success');
    renderMembers();
    renderDashboard();
  });
}

function openEditMember(id) {
  const members = getMembers();
  const member = members.find(m => m.id === id);
  if (!member) return;
  modal.open('Edit Member', document.getElementById('form-member').content.cloneNode(true));
  document.getElementById('member-name').value = member.name;
  document.getElementById('member-email').value = member.email;
  document.getElementById('member-phone').value = member.phone || '';
  document.getElementById('member-date').value = member.membership_date || '';
  document.getElementById('member-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateMemberForm()) return;
    const idx = members.findIndex(m => m.id === id);
    if (idx === -1) return;
    members[idx] = { ...members[idx], name: document.getElementById('member-name').value.trim(), email: document.getElementById('member-email').value.trim(), phone: document.getElementById('member-phone').value.trim(), membership_date: document.getElementById('member-date').value };
    setMembers(members);
    modal.close();
    toast('Member updated successfully', 'success');
    renderMembers();
    renderDashboard();
    if (currentMemberDetailId === id) showMemberDetail(id);
  });
}

function validateMemberForm() {
  const name = document.getElementById('member-name');
  const email = document.getElementById('member-email');
  const date = document.getElementById('member-date');
  let valid = true;
  ['err-member-name', 'err-member-email', 'err-member-date'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = ''; });
  [name, email, date].forEach(i => { if (i) i.classList.remove('error'); });
  if (!name || !name.value.trim()) { const err = document.getElementById('err-member-name'); if (err) { err.textContent = 'Name is required'; name.classList.add('error'); valid = false; } }
  if (!email || !email.value.trim()) { const err = document.getElementById('err-member-email'); if (err) { err.textContent = 'Email is required'; email.classList.add('error'); valid = false; } }
  if (!date || !date.value) { const err = document.getElementById('err-member-date'); if (err) { err.textContent = 'Membership date is required'; date.classList.add('error'); valid = false; } }
  return valid;
}

function confirmDeleteMember(id) {
  const members = getMembers();
  const member = members.find(m => m.id === id);
  if (!member) return;
  const issued = getIssues().filter(i => i.member_id === id && i.status === 'issued');
  if (issued.length > 0) {
    toast('Cannot delete: member has issued books. Return them first.', 'error');
    return;
  }
  const tpl = document.getElementById('confirm-delete').content.cloneNode(true);
  tpl.querySelector('#confirm-message').textContent = `Delete member "${member.name}"?`;
  modal.open('Delete Member', tpl);
  document.getElementById('confirm-delete-btn').addEventListener('click', () => {
    setMembers(members.filter(m => m.id !== id));
    setIssues(getIssues().filter(i => i.member_id !== id));
    modal.close();
    toast('Member deleted', 'success');
    if (currentMemberDetailId === id) { currentMemberDetailId = null; showPage('members'); }
    renderMembers();
    renderDashboard();
  });
}

// ---------- Pagination ----------
function renderPagination(containerId, current, totalPages, onPage) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  if (totalPages <= 1) return;
  const prev = document.createElement('button');
  prev.textContent = 'Previous';
  prev.disabled = current <= 1;
  prev.addEventListener('click', () => onPage(current - 1));
  container.appendChild(prev);
  const info = document.createElement('span');
  info.className = 'page-info';
  info.textContent = `Page ${current} of ${totalPages}`;
  container.appendChild(info);
  const next = document.createElement('button');
  next.textContent = 'Next';
  next.disabled = current >= totalPages;
  next.addEventListener('click', () => onPage(current + 1));
  container.appendChild(next);
}

// ---------- Global search (books) ----------
function applyGlobalSearch() {
  const input = document.getElementById('global-search');
  if (!input) return;
  const q = input.value.trim();
  if (q) {
    bookSearchQuery = q;
    bookCategoryFilter = '';
    showPage('books');
    document.getElementById('book-search').value = q;
    renderBooks();
  }
}

function escapeHtml(str) {
  if (str == null) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Init ----------
function init() {
  seedDataIfEmpty();
  modal.init();
  document.querySelectorAll('.nav-link[data-page]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      if (page === 'members' && currentMemberDetailId) currentMemberDetailId = null;
      showPage(page);
    });
  });
  document.getElementById('btn-back-members').addEventListener('click', () => { currentMemberDetailId = null; showPage('members'); });
  document.getElementById('btn-add-book').addEventListener('click', openAddBook);
  document.getElementById('btn-add-member').addEventListener('click', openAddMember);
  document.getElementById('btn-issue-book').addEventListener('click', openIssueBook);
  document.getElementById('book-search').addEventListener('input', () => { bookSearchQuery = document.getElementById('book-search').value; bookPage = 1; renderBooks(); });
  document.getElementById('book-category-filter').addEventListener('change', () => { bookCategoryFilter = document.getElementById('book-category-filter').value; bookPage = 1; renderBooks(); });
  document.getElementById('global-search').addEventListener('keydown', (e) => { if (e.key === 'Enter') applyGlobalSearch(); });
  showPage('dashboard');
}

document.addEventListener('DOMContentLoaded', init);
