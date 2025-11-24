document.addEventListener("DOMContentLoaded", () => {
  // --- Tab handling ---
  const navTabs = document.querySelectorAll(".nav-tab");
  const tabSections = {
    overview: document.getElementById("tab-overview"),
    smart: document.getElementById("tab-smart"),
    markets: document.getElementById("tab-markets"),
    revenue: document.getElementById("tab-revenue")
  };

  navTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      navTabs.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      Object.entries(tabSections).forEach(([key, section]) => {
        section.classList.toggle("hidden", key !== target);
      });
    });
  });

  // --- Smart Spend ---

  const jobTitle = document.getElementById("job-title");
  const jobLocation = document.getElementById("job-location");
  const jobIndustry = document.getElementById("job-industry");
  const jobSeniority = document.getElementById("job-seniority");
  const jobUrgency = document.getElementById("job-urgency");
  const jobTargetHires = document.getElementById("job-target-hires");
  const jobBudget = document.getElementById("job-budget");
  const btnGeneratePlan = document.getElementById("btn-generate-plan");

  const planHeadline = document.getElementById("plan-headline");
  const kpiCpc = document.getElementById("kpi-cpc");
  const kpiCpcNote = document.getElementById("kpi-cpc-note");
  const kpiCpa = document.getElementById("kpi-cpa");
  const kpiCpaNote = document.getElementById("kpi-cpa-note");
  const kpiApplies = document.getElementById("kpi-applies");
  const kpiAppliesNote = document.getElementById("kpi-applies-note");
  const channelGrid = document.getElementById("channel-grid");
  const insightsList = document.getElementById("insights-list");

  function baseCpcFor(location, industry, seniority) {
    let base = 1.2; // default in some blended currency

    // Location effect
    if (location === "US" || location === "UK") base += 1.0;
    if (location === "DE") base += 0.8;
    if (location === "BR" || location === "IN") base -= 0.3;

    // Industry effect
    if (industry === "tech" || industry === "finance") base += 0.7;
    if (industry === "healthcare") base += 0.4;
    if (industry === "retail" || industry === "logistics") base -= 0.1;

    // Seniority effect
    if (seniority === "senior") base += 0.6;
    if (seniority === "exec") base += 1.0;
    if (seniority === "entry") base -= 0.4;

    return Math.max(base, 0.5);
  }

  function urgencyMultiplier(urgency) {
    if (urgency === "rush") return 1.25;
    if (urgency === "flex") return 0.9;
    return 1.0;
  }

  function formatCurrencyUSD(num) {
    return "$" + num.toFixed(2);
  }

  function generatePlan() {
    const title = jobTitle.value.trim() || "this role";
    const loc = jobLocation.value;
    const ind = jobIndustry.value;
    const sen = jobSeniority.value;
    const urg = jobUrgency.value;
    const target = Number(jobTargetHires.value) || 1;
    const budget = Number(jobBudget.value) || 0;

    const baseCpc = baseCpcFor(loc, ind, sen) * urgencyMultiplier(urg);
    const cpcMin = baseCpc * 0.9;
    const cpcMax = baseCpc * 1.2;

    const impliedClicks = budget / ((cpcMin + cpcMax) / 2 || 1);
    const applyRate = 0.12; // illustrative
    const qualifiedRate = 0.5;
    const qualifiedApplies = Math.round(impliedClicks * applyRate * qualifiedRate);
    const cpa = budget / Math.max(target, 1);

    const locationLabel = jobLocation.options[jobLocation.selectedIndex].text;
    const urgencyLabel = jobUrgency.options[jobUrgency.selectedIndex].text;

    planHeadline.textContent = `Plan: hire ~${target} for ${title} in ${locationLabel} in ${urgencyLabel.toLowerCase()}, using a balanced multi-channel mix.`;

    kpiCpc.textContent = `${formatCurrencyUSD(cpcMin)} – ${formatCurrencyUSD(cpcMax)}`;
    kpiCpcNote.textContent = `Benchmarked for ${sen} roles in ${locationLabel}, adjusted for ${urgencyLabel.toLowerCase()}.`;

    kpiCpa.textContent = formatCurrencyUSD(cpa);
    kpiCpaNote.textContent = `Directionally: total budget ÷ target hires, assuming a healthy funnel.`;

    kpiApplies.textContent = qualifiedApplies.toLocaleString("en-US");
    kpiAppliesNote.textContent = `At ~12% apply rate and 50% qualification, this gives enough volume to hit ${target} hires with buffer.`;

    // Channel mix
    const channels = [
      { id: "aggregators", name: "Aggregators & job boards", baseShare: 0.45 },
      { id: "search", name: "Search (Google / Bing)", baseShare: 0.2 },
      { id: "social", name: "Paid social", baseShare: 0.18 },
      { id: "niche", name: "Niche / vertical boards", baseShare: 0.12 },
      { id: "retarget", name: "Retargeting / CRM", baseShare: 0.05 }
    ];

    // Adjust shares a bit based on industry & urgency
    channels.forEach((c) => {
      let shift = 0;
      if (ind === "tech" && c.id === "social") shift += 0.03;
      if (ind === "tech" && c.id === "niche") shift += 0.02;
      if (ind === "retail" && c.id === "aggregators") shift += 0.05;
      if (urg === "rush" && c.id === "search") shift += 0.03;
      if (urg === "rush" && c.id === "retarget") shift += 0.02;
      c.share = Math.max(c.baseShare + shift, 0.02);
    });

    // Normalize to 1
    const totalShare = channels.reduce((acc, c) => acc + c.share, 0);
    channels.forEach((c) => (c.share = c.share / totalShare));

    channelGrid.innerHTML = "";
    channels.forEach((c, idx) => {
      const allocated = budget * c.share;
      const card = document.createElement("div");
      card.className = "channel-card";
      const badgeLabel =
        idx === 0 ? "Core" : idx === channels.length - 1 ? "Option" : "Support";
      card.innerHTML = `
        <div class="channel-header">
          <span class="channel-name">${c.name}</span>
          <span class="channel-allocation">${Math.round(c.share * 100)}% · ${formatCurrencyUSD(
        allocated / 80
      )} equiv.</span>
        </div>
        <div>
          <span class="channel-badge">${badgeLabel}</span>
        </div>
        <p style="margin:0.25rem 0 0;font-size:0.76rem;color:var(--text-soft);">
          Use this as the starting mix; in a real Joveo setup, this would be continuously updated by live auction and conversion data.
        </p>
      `;
      channelGrid.appendChild(card);
    });

    // Insights
    const insights = [];

    if (urg === "rush") {
      insights.push(
        "Because this is a critical role, the plan leans slightly into search + retargeting to capture in-market talent quickly."
      );
    } else if (urg === "flex") {
      insights.push(
        "With a flexible timeline, there is room to experiment with lower-cost channels and build warmer candidate pools."
      );
    }

    if (ind === "tech") {
      insights.push("Tech / SaaS roles typically reward stronger presence on niche boards and social.");
    }
    if (sen === "exec") {
      insights.push(
        "Director+ roles may require a more curated approach; consider layering in outbound or executive search alongside programmatic."
      );
    }

    insights.push(
      "Once this plan runs for a few weeks, SpendRoute could be tied into Joveo's data to auto-tune bids, pause underperforming channels, and suggest follow-up experiments."
    );

    insightsList.innerHTML = insights.map((i) => `<li>${i}</li>`).join("");
  }

  btnGeneratePlan.addEventListener("click", generatePlan);

  // --- Markets ---

  const marketRole = document.getElementById("market-role");
  const marketOrigin = document.getElementById("market-origin");
  const marketGoalRow = document.getElementById("market-goal-row");
  const marketCards = document.getElementById("market-cards");
  const marketTableRows = document.getElementById("market-table-rows");

  let marketGoal = "cost";

  const marketProfiles = {
    US: { label: "US", costIdx: 1.0, availIdx: 0.7, speedIdx: 0.7 },
    UK: { label: "UK", costIdx: 0.95, availIdx: 0.65, speedIdx: 0.68 },
    IN: { label: "India", costIdx: 0.35, availIdx: 0.9, speedIdx: 0.8 },
    DE: { label: "Germany", costIdx: 0.85, availIdx: 0.6, speedIdx: 0.6 },
    BR: { label: "Brazil", costIdx: 0.45, availIdx: 0.75, speedIdx: 0.72 },
    PL: { label: "Poland", costIdx: 0.55, availIdx: 0.7, speedIdx: 0.76 },
    PH: { label: "Philippines", costIdx: 0.3, availIdx: 0.85, speedIdx: 0.82 }
  };

  function describeAvailability(idx) {
    if (idx >= 0.85) return "Very high";
    if (idx >= 0.7) return "High";
    if (idx >= 0.55) return "Medium";
    return "Niche / harder to find";
  }

  function describeSpeed(idx) {
    if (idx >= 0.8) return "Fast";
    if (idx >= 0.65) return "Moderate";
    return "Slower";
  }

  function describeCost(idx) {
    if (idx <= 0.4) return "Low";
    if (idx <= 0.7) return "Medium";
    return "High";
  }

  function computeMarketScore(profile, goal) {
    // Lower cost = better, higher availability/speed = better
    const costScore = 1 - profile.costIdx;
    const availScore = profile.availIdx;
    const speedScore = profile.speedIdx;

    if (goal === "cost") return costScore * 0.6 + availScore * 0.25 + speedScore * 0.15;
    if (goal === "speed") return speedScore * 0.6 + availScore * 0.25 + costScore * 0.15;
    if (goal === "quality") return availScore * 0.5 + speedScore * 0.3 + costScore * 0.2;
    return (costScore + availScore + speedScore) / 3;
  }

  function renderMarkets() {
    const origin = marketOrigin.value;
    const role = marketRole.value;
    // role is not yet used in scoring but could be in a v2

    const candidates = Object.entries(marketProfiles)
      .filter(([code]) => code !== origin)
      .map(([code, profile]) => {
        const score = computeMarketScore(profile, marketGoal);
        return { code, score, ...profile };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    marketCards.innerHTML = "";
    candidates.forEach((m, idx) => {
      const card = document.createElement("article");
      card.className = "market-card" + (idx === 0 ? " highlight" : "");
      const goalLabel =
        marketGoal === "cost"
          ? "Lower cost per hire"
          : marketGoal === "speed"
          ? "Faster hiring"
          : "Better match quality";

      card.innerHTML = `
        <h4>${m.label}</h4>
        <span class="market-tag">${goalLabel}</span>
        <p class="market-metric"><strong>Relative cost:</strong> ${describeCost(m.costIdx)}</p>
        <p class="market-metric"><strong>Talent availability:</strong> ${describeAvailability(
          m.availIdx
        )}</p>
        <p class="market-metric"><strong>Time to fill:</strong> ${describeSpeed(m.speedIdx)}</p>
        <p class="market-metric"><span>Score for this goal:</span> ${(m.score * 100).toFixed(
          0
        )}/100</p>
      `;
      marketCards.appendChild(card);
    });

    // Table: include origin + candidates
    marketTableRows.innerHTML = "";
    const rows = [origin, ...candidates.map((c) => c.code)];
    rows.forEach((code) => {
      const p = marketProfiles[code];
      const isOrigin = code === origin;
      const row = document.createElement("div");
      row.className = "table-row";
      const badge =
        !isOrigin && code === candidates[0].code
          ? '<span class="badge-pulse">Suggested</span>'
          : isOrigin
          ? '<span class="badge-pulse" style="background-color:rgba(248,113,113,0.18);color:var(--danger);">Current</span>'
          : "";

      row.innerHTML = `
        <span>${p.label} ${badge}</span>
        <span>${describeCost(p.costIdx)}</span>
        <span>${describeAvailability(p.availIdx)}</span>
        <span>${describeSpeed(p.speedIdx)}</span>
      `;
      marketTableRows.appendChild(row);
    });
  }

  marketGoalRow.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip-toggle");
    if (!btn) return;
    marketGoalRow.querySelectorAll(".chip-toggle").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    marketGoal = btn.dataset.goal;
    renderMarkets();
  });

  [marketRole, marketOrigin].forEach((el) => {
    el.addEventListener("change", renderMarkets);
  });

  // --- Revenue impact ---

  const revAccounts = document.getElementById("rev-accounts");
  const revAccountsLabel = document.getElementById("rev-accounts-label");
  const revMonthlySpend = document.getElementById("rev-monthly-spend");
  const revMonthlySpendLabel = document.getElementById("rev-monthly-spend-label");
  const revSpendLift = document.getElementById("rev-spend-lift");
  const revSpendLiftLabel = document.getElementById("rev-spend-lift-label");
  const revFeeRate = document.getElementById("rev-fee-rate");
  const revFeeRateLabel = document.getElementById("rev-fee-rate-label");

  const revBaseline = document.getElementById("rev-baseline");
  const revWith = document.getElementById("rev-with");
  const revUpside = document.getElementById("rev-upside");
  const revUpsideNote = document.getElementById("rev-upside-note");
  const revDetail = document.getElementById("rev-detail");

  function formatINR(value) {
    return "₹" + Math.round(value).toLocaleString("en-IN");
  }

  function renderRevenue() {
    const accounts = Number(revAccounts.value);
    const monthlySpend = Number(revMonthlySpend.value); // INR
    const spendLift = Number(revSpendLift.value) / 100;
    const feeRate = Number(revFeeRate.value) / 100;

    revAccountsLabel.textContent = accounts;
    revMonthlySpendLabel.textContent = monthlySpend.toLocaleString("en-IN");
    revSpendLiftLabel.textContent = (spendLift * 100).toFixed(0);
    revFeeRateLabel.textContent = (feeRate * 100).toFixed(0);

    const baselineMonthly = accounts * monthlySpend * feeRate;
    const withSpendRouteMonthly = accounts * monthlySpend * (1 + spendLift) * feeRate;
    const deltaMonthly = withSpendRouteMonthly - baselineMonthly;
    const deltaAnnual = deltaMonthly * 12;

    revBaseline.textContent = formatINR(baselineMonthly) + " / month";
    revWith.textContent = formatINR(withSpendRouteMonthly) + " / month";
    revUpside.textContent = formatINR(deltaAnnual) + " / year";

    const percLift = baselineMonthly > 0 ? (deltaMonthly / baselineMonthly) * 100 : 0;
    revUpsideNote.textContent = `~${percLift.toFixed(
      1
    )}% monthly revenue uplift on these accounts, purely from better planning and expansion calls.`;

    revDetail.innerHTML = `
      <p>With <strong>${accounts}</strong> accounts spending an average of <strong>${formatINR(
      monthlySpend
    )}</strong> per month, and SpendRoute nudging a <strong>${(
      spendLift * 100
    ).toFixed(0)}%</strong> lift in routed media, Joveo unlocks roughly <strong>${formatINR(
      deltaAnnual
    )}</strong> in additional annual revenue at a <strong>${(feeRate * 100).toFixed(
      0
    )}%</strong> effective margin.</p>
      <p>In a real initiative, I would plug actual client segments, historic elasticity, churn risk, and attach rates into this model to prioritise where a &ldquo;SpendRoute&rdquo; style product should launch first.</p>
    `;
  }

  [revAccounts, revMonthlySpend, revSpendLift, revFeeRate].forEach((el) => {
    el.addEventListener("input", renderRevenue);
  });

  // --- Init ---
  renderMarkets();
  renderRevenue();
  // seed smart plan so panel doesn't look empty
  generatePlan();
});
