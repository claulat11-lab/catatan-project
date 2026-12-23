// Tahun pada baris hak cipta mengikuti tahun berjalan.
for (const e of document.querySelectorAll('.thn')) e.textContent = Math.max(2026, new Date().getFullYear());
