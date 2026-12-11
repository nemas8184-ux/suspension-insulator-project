# Mapping Voltage Gradient Across a String of Suspension Insulators

An interactive **2D Virtual Labs** B.Tech Electrical Engineering educational simulation demonstrating non-uniform AC voltage distribution and string efficiency across high-voltage suspension insulator strings.

> **Educational Simulation Notice:** All voltage values, gradients, and efficiencies are computed analytically from an ideal lumped-capacitance steady-state AC circuit model. This project is a 2D mathematical simulation for academic learning, not a physical high-voltage laboratory test.

---

## Virtual Labs Interface & Modules

The application uses a clean Virtual Labs layout featuring a white header with emblem, orange horizontal divider, dynamic breadcrumb trail, collapsible vertical left sidebar, and right-hand interactive content pane:

1. **Aim** — Experiment objectives, learning outcomes, and virtual apparatus overview.
2. **Theory** — Physical mechanism of non-uniform voltage grading, lumped-capacitance equivalent SVG circuit, KCL nodal equations, and methods to improve string efficiency.
3. **Pretest** — 5-question conceptual readiness quiz with instant grading and explanations.
4. **Procedure** — Step-by-step Virtual Lab guide with an interactive progress checklist.
5. **Simulation** — Interactive **2D Suspension Insulator Schematic** (1–15 vertical discs between tower cross-arm and HV conductor, per-disc voltage callouts, stress color-coding, stray capacitance paths, Ceramic/Glass style), controls ($n$, $V$, $K$), **Calculate / Reset / Compare / Pin Baseline**, KPI cards, **2D Voltage Distribution Graph** (`kV` / `%`), **Cumulative Voltage Profile Graph** ($V_0 \to V_n$), and **String Efficiency Sensitivity ($\eta$ vs $K$)** graph.
6. **Posttest** — 5-question outcome assessment quiz with instant feedback.
7. **Results Table** — Disc-by-disc tabular readout ($V_{i-1}$, $V_i$, $v_i$, $\%$, uniform reference, deviation, stress level) with CSV export.
8. **Academic Report** — Structured mini-project documentation (Introduction, Objectives, Working Principle, Applications, Results & Discussion with live metrics, Conclusion).
9. **Verification** — Built-in automated mathematical verification suite (`tests.js`).
10. **References** — Standard power systems textbooks and IEEE/IEC references.
11. **Feedback** — Interactive session feedback form with validation.

---

## Project Structure

```text
suspension-insulator-project/
├── index.html   # Virtual Labs layout, 11 modules, 2D SVG schematic, Chart.js graphs & quizzes
├── style.css    # Virtual Labs white/blue/orange responsive stylesheet
├── script.js    # Nodal solver, 2D SVG schematic builder, Chart.js 2D graphs & VLab controller
├── tests.js     # Automated mathematical verification suite (browser & Node.js)
├── backup/      # Snapshot backup of previous 3D Virtual Labs version before 2D conversion
└── README.md    # Documentation and local setup instructions
```

---

## How to Run Locally

1. **Direct Browser Open:**
   Double-click `index.html` (or open `file:///.../index.html` in Chrome, Edge, or Firefox). *(Internet access is only needed for Chart.js CDN; the 2D schematic and nodal calculations work even offline.)*
2. **Local Static Server (Recommended):**
   Serve the folder with any static HTTP server (e.g., VS Code **Live Server**, `python -m http.server 8080`, or `npx serve .`) and open `http://localhost:8080`.

### Running Verification Tests
- **In the Browser:** Open the **Verification** module from the left sidebar (runs automatically on load, or click **Run Verification Tests**).
- **Via Node.js (optional):**
  ```bash
  node tests.js
  ```

---

## Mathematical Summary

For an $n$-disc suspension string with applied phase-to-ground voltage $V$ and capacitance ratio $K = C_1 / C$:

1. **KCL at intermediate node $i \in \{1, \dots, n-1\}$:**
   $$-V_{i-1} + (2 + K)V_i - V_{i+1} = 0, \quad V_0 = 0, \quad V_n = V$$
2. **Disc voltage across unit $i$:**
   $$v_i = V_i - V_{i-1}$$
3. **Voltage conservation:**
   $$\sum_{i=1}^{n} v_i = V_n - V_0 = V$$
4. **String efficiency:**
   $$\eta = \frac{V}{n \cdot v_n} \times 100\%$$
