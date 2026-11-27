(async () => {
  const { total } = await UF.todayMeters();
  document.getElementById('num').textContent = UF.formatMeters(total);
  document.getElementById('cmp').textContent = `scrolled today · ${UF.compare(total)}`;
})();
