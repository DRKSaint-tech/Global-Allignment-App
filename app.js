/* =================================================================
   Needleman-Wunsch Global Alignment – app.js
   ================================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const seq1Input   = document.getElementById("seq1");
  const seq2Input   = document.getElementById("seq2");
  const matchInput  = document.getElementById("match");
  const mismatchInp = document.getElementById("mismatch");
  const gapInput    = document.getElementById("gap");
  const alignBtn    = document.getElementById("align-btn");
  const errorMsg    = document.getElementById("error-msg");
  const resultsEl   = document.getElementById("results-section");
  const scoreEl     = document.getElementById("score-value");
  const alignDisp   = document.getElementById("alignment-display");
  const matrixWrap  = document.getElementById("matrix-wrapper");

  alignBtn.addEventListener("click", runAlignment);

  // Allow Enter key to trigger alignment
  [seq1Input, seq2Input, matchInput, mismatchInp, gapInput].forEach(el => {
    el.addEventListener("keydown", e => { if (e.key === "Enter") runAlignment(); });
  });

  /* ----- Main handler ----- */
  function runAlignment() {
    errorMsg.textContent = "";
    const s1 = seq1Input.value.trim().toUpperCase();
    const s2 = seq2Input.value.trim().toUpperCase();

    if (!s1 || !s2) { showError("Please enter both sequences."); return; }
    if (!/^[A-Z]+$/.test(s1) || !/^[A-Z]+$/.test(s2)) {
      showError("Sequences must contain only letters (A-Z)."); return;
    }

    const matchScore    = parseInt(matchInput.value, 10)  || 0;
    const mismatchScore = parseInt(mismatchInp.value, 10) || 0;
    const gapPenalty    = parseInt(gapInput.value, 10)     || 0;

    const result = needlemanWunsch(s1, s2, matchScore, mismatchScore, gapPenalty);
    displayResults(result, s1, s2);
  }

  /* ----- Needleman-Wunsch Algorithm ----- */
  function needlemanWunsch(seq1, seq2, matchS, mismatchS, gapS) {
    const m = seq1.length;
    const n = seq2.length;

    // Initialise score & traceback matrices
    const score = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    // traceback: 0 = none, 1 = diag, 2 = up, 3 = left
    const trace = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

    // Base cases
    for (let i = 1; i <= m; i++) { score[i][0] = i * gapS; trace[i][0] = 2; }
    for (let j = 1; j <= n; j++) { score[0][j] = j * gapS; trace[0][j] = 3; }

    // Fill
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const diagScore = score[i - 1][j - 1] + (seq1[i - 1] === seq2[j - 1] ? matchS : mismatchS);
        const upScore   = score[i - 1][j] + gapS;
        const leftScore = score[i][j - 1] + gapS;
        const best = Math.max(diagScore, upScore, leftScore);
        score[i][j] = best;
        if (best === diagScore)      trace[i][j] = 1;
        else if (best === upScore)   trace[i][j] = 2;
        else                         trace[i][j] = 3;
      }
    }

    // Traceback
    let align1 = "", align2 = "";
    let i = m, j = n;
    const path = [];
    path.push([i, j]);

    while (i > 0 || j > 0) {
      const dir = trace[i][j];
      if (dir === 1) {      // diagonal
        align1 = seq1[i - 1] + align1;
        align2 = seq2[j - 1] + align2;
        i--; j--;
      } else if (dir === 2) { // up
        align1 = seq1[i - 1] + align1;
        align2 = "-" + align2;
        i--;
      } else {               // left
        align1 = "-" + align1;
        align2 = seq2[j - 1] + align2;
        j--;
      }
      path.push([i, j]);
    }

    return { score, trace, path: new Set(path.map(p => p[0] + "," + p[1])), finalScore: score[m][n], align1, align2 };
  }

  /* ----- Display Results ----- */
  function displayResults(result, seq1, seq2) {
    resultsEl.classList.remove("hidden");

    // Score with pop animation
    scoreEl.textContent = result.finalScore;
    scoreEl.classList.remove("score-pop");
    void scoreEl.offsetWidth; // trigger reflow
    scoreEl.classList.add("score-pop");

    // Alignment visualization
    renderAlignment(result.align1, result.align2);

    // DP Matrix
    renderMatrix(result.score, result.trace, result.path, seq1, seq2);

    // Scroll to results
    resultsEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ----- Render Alignment ----- */
  function renderAlignment(a1, a2) {
    alignDisp.innerHTML = "";

    const row1 = document.createElement("div");
    const row2 = document.createElement("div"); // connector
    const row3 = document.createElement("div");

    const lbl1 = span("Seq 1:  ", "label");
    const lbl2 = span("        ", "label");
    const lbl3 = span("Seq 2:  ", "label");
    row1.appendChild(lbl1);
    row2.appendChild(lbl2);
    row3.appendChild(lbl3);

    for (let k = 0; k < a1.length; k++) {
      const c1 = a1[k], c2 = a2[k];
      let cls;
      if (c1 === "-" || c2 === "-") cls = "gap";
      else if (c1 === c2) cls = "match";
      else cls = "mismatch";

      row1.appendChild(span(c1, "char-" + cls));
      row3.appendChild(span(c2, "char-" + cls));

      if (cls === "match")        row2.appendChild(span("|", "connector-match"));
      else if (cls === "mismatch") row2.appendChild(span(".", "connector-mismatch"));
      else                         row2.appendChild(span(" ", "connector-gap"));
    }

    alignDisp.appendChild(row1);
    alignDisp.appendChild(row2);
    alignDisp.appendChild(row3);
  }

  function span(text, cls) {
    const s = document.createElement("span");
    s.textContent = text;
    if (cls) s.className = cls;
    return s;
  }

  /* ----- Render DP Matrix ----- */
  function renderMatrix(score, trace, pathSet, seq1, seq2) {
    const m = seq1.length, n = seq2.length;
    const table = document.createElement("table");

    // Header row: empty | empty | seq2 chars
    const thead = document.createElement("tr");
    thead.appendChild(th(""));
    thead.appendChild(th(""));
    for (let j = 0; j < n; j++) thead.appendChild(th(seq2[j]));
    table.appendChild(thead);

    for (let i = 0; i <= m; i++) {
      const tr = document.createElement("tr");
      // Row header
      tr.appendChild(th(i === 0 ? "" : seq1[i - 1]));

      for (let j = 0; j <= n; j++) {
        const td = document.createElement("td");
        td.textContent = score[i][j];

        if (pathSet.has(i + "," + j)) {
          td.classList.add("on-path");
          // Arrow for path cells (except origin)
          if (i > 0 || j > 0) {
            const dir = trace[i][j];
            if (dir === 1) td.classList.add("arrow-diag");
            else if (dir === 2) td.classList.add("arrow-up");
            else td.classList.add("arrow-left");
          }
        }
        tr.appendChild(td);
      }
      table.appendChild(tr);
    }

    matrixWrap.innerHTML = "";
    matrixWrap.appendChild(table);
  }

  function th(text) {
    const el = document.createElement("th");
    el.textContent = text;
    return el;
  }

  function showError(msg) {
    errorMsg.textContent = msg;
    resultsEl.classList.add("hidden");
  }
});
