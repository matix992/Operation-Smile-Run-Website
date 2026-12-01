// ============================================
// main.js — small interactive bits for the site
// ============================================

// ---------- Mobile menu ----------
const toggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

toggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  toggle.setAttribute("aria-expanded", isOpen);
});

// Close the menu after tapping a link
navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    toggle.setAttribute("aria-expanded", false);
  });
});

// ---------- Countdown to race day ----------
const countdown = document.querySelector(".countdown");

if (countdown) {
  const raceDate = new Date(countdown.dataset.date);

  const update = () => {
    const msLeft = Math.max(0, raceDate - new Date());
    const minutes = Math.floor(msLeft / 60000);

    countdown.querySelector('[data-unit="days"]').textContent = Math.floor(minutes / 1440);
    countdown.querySelector('[data-unit="hours"]').textContent = Math.floor((minutes % 1440) / 60);
    countdown.querySelector('[data-unit="minutes"]').textContent = minutes % 60;
  };

  update();
  setInterval(update, 30000);
}

// ---------- Footer year ----------
document.getElementById("year").textContent = new Date().getFullYear();
