function formatRs(value) {
  return "Rs " + Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function renderList(elementId, items) {
  const ul = document.getElementById(elementId);
  ul.innerHTML = "";
  if (!items.length) {
    const li = document.createElement("li");
    li.textContent = "None";
    ul.appendChild(li);
    return;
  }
  items.forEach((m) => {
    const li = document.createElement("li");
    li.textContent = `${m.name} (${m.type.replace("_", " ")})`;
    ul.appendChild(li);
  });
}

async function loadDashboard(period) {
  const res = await fetch(`/api/dashboard?period=${encodeURIComponent(period)}`);
  if (!res.ok) {
    document.getElementById("dateRange").textContent = "Failed to load dashboard data.";
    return;
  }
  const data = await res.json();

  document.getElementById("dateRange").textContent =
    `Showing ${data.period.toUpperCase()} (${data.start_date} to ${data.end_date})`;

  const s = data.summary;
  document.getElementById("totalIncome").textContent = formatRs(s.total_income);
  document.getElementById("totalDiesel").textContent = formatRs(s.total_diesel_cost);
  document.getElementById("netProfit").textContent = formatRs(s.net_profit);
  document.getElementById("totalDues").textContent = formatRs(s.total_dues);
  document.getElementById("fleetCounts").textContent =
    `${s.busy_count} / ${s.idle_count} / ${s.maintenance_count}`;

  // Dues by village
  const vBody = document.getElementById("villageTableBody");
  vBody.innerHTML = "";
  data.dues_by_village.forEach((row) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row.village}</td>
      <td class="num">${formatRs(row.total_billed)}</td>
      <td class="num">${formatRs(row.total_paid)}</td>
      <td class="num ${row.dues > 0 ? "dues-high" : ""}">${formatRs(row.dues)}</td>
    `;
    vBody.appendChild(tr);
  });

  // Busy vs idle vs maintenance
  document.getElementById("busyCount").textContent = s.busy_count;
  document.getElementById("idleCount").textContent = s.idle_count;
  document.getElementById("maintCount").textContent = s.maintenance_count;
  renderList("busyList", data.fleet_status.busy);
  renderList("idleList", data.fleet_status.idle);
  renderList("maintList", data.fleet_status.maintenance);

  // Machine table
  const mBody = document.getElementById("machineTableBody");
  mBody.innerHTML = "";
  data.machines.forEach((m) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${m.name}</td>
      <td>${m.type.replace("_", " ")}</td>
      <td>Rs ${m.rate}/${m.unit}</td>
      <td><span class="badge ${m.status}">${m.status}</span></td>
      <td class="num">${formatRs(m.income)}</td>
      <td class="num">${formatRs(m.diesel_cost)}</td>
      <td class="num">${formatRs(m.profit)}</td>
    `;
    mBody.appendChild(tr);
  });
}

document.querySelectorAll(".period-buttons button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".period-buttons button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    loadDashboard(btn.dataset.period);
  });
});

loadDashboard("season");
