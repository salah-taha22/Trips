document.addEventListener('DOMContentLoaded', () => {
  const start = document.querySelector('#start_date');
  const end = document.querySelector('#end_date');
  if (start && end) start.addEventListener('change', () => { end.min = start.value; });
});
