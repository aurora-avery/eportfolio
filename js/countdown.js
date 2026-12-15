// ðŸŽ¯ Set target date (adjust year if needed)
    const targetDate = new Date("October 16, 2025 13:10:00").getTime();

    const countdownEl = document.getElementById("countdown");

    const updateCountdown = () => {
      const now = new Date().getTime();
      const timeLeft = targetDate - now;

      if (timeLeft <= 0) {
        countdownEl.textContent = "ðŸŽ‰ Time reached!";
        clearInterval(timer);
        return;
      }

      const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
      const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

        countdownEl.textContent = `Time to Exam #1...  ${days} days ${hours} hours ${minutes} minutes ${seconds} seconds`;

    };

    const timer = setInterval(updateCountdown, 1000);
    updateCountdown(); // Initial call