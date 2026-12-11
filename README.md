# Mapping Voltage Gradient Across a String of Suspension Insulators

> **Student Project Disclaimer:** This project is an educational mini project built using the publicly available **Virtual Labs Phase-3 Experiment Template** (`https://github.com/virtual-labs/ph3-exp-template`). It is **not** officially published or approved by Virtual Labs.

---

## Project Structure (Virtual Labs Phase-3 Template Alignment)

```text
suspension-insulator-project/
├── index.html                                    # Official Virtual Labs Phase-3 experiment interface (8 sections)
├── style.css                                     # Official Virtual Labs Phase-3 white/blue/orange shell styling
├── script.js                                     # Navigation, breadcrumbs, 10-question Pretest/Posttest & Feedback
├── exe-mapping-voltage-gradient/                 # Official ph3-exp-template repository layout
│   ├── experiment/
│   │   ├── aim.md
│   │   ├── theory.md
│   │   ├── procedure.md
│   │   ├── pretest.json                          # 10 Pretest MCQs
│   │   ├── posttest.json                         # 10 Posttest MCQs
│   │   ├── references.md
│   │   ├── contributors.md
│   │   ├── experiment-name.md
│   │   └── simulation/
│   │       ├── index.html                        # Standalone Phase-3 2D simulation entry point
│   │       ├── css/main.css                      # Shared 2D simulation CSS
│   │       ├── js/main.js                        # Interactive 2D SVG circular-disc model + Nodal Solver + Chart.js
│   │       └── images/equivalent-circuit.svg     # Lumped-capacitance ladder schematic
│   ├── pedagogy/
│   └── storyboard/
├── backup/                                       # Archived previous versions
└── README.md
```

---

## Sidebar Sections (Exact 8-Section Structure)
1. **Aim** — Objectives and learning outcomes
2. **Theory** — Suspension insulator string, voltage distribution, string efficiency, shunt/stray capacitance, and nodal KCL equations
3. **Pretest** — 10 MCQs (A–D) with **Submit**, score out of 10, post-submission explanations, and **Retake**
4. **Procedure** — Numbered instructions for operating the 2D simulation
5. **Simulation** — Interactive **2D side-view SVG umbrella-disc** suspension insulator model (tower cross-arm at top, HV conductor at bottom, flared porcelain/glass skirt with cap-and-pin connectors, per-disc voltage & horizontal indicator bars, stress coloring), disc count/voltage/capacitance ratio/material controls, **Calculate / Reset / Compare / Pin**, **Chart.js** graphs, and disc-by-disc voltage table
6. **Posttest** — 10 distinct MCQs (A–D) with **Submit**, score out of 10, post-submission explanations, and **Retake**
7. **References** — Textbooks and IEEE/IEC standards
8. **Feedback** — Interactive student feedback form

---

## Running Locally
- Open [index.html](index.html) in a modern browser (or serve the workspace with any static server such as VS Code Live Server, `python -m http.server 8080`, or `npx serve .`).
- The standalone 2D simulation can also be opened directly via [exe-mapping-voltage-gradient/experiment/simulation/index.html](exe-mapping-voltage-gradient/experiment/simulation/index.html).
- Mathematical solver checks can be executed via Node.js:
  ```bash
  node -e "const {solveInsulatorString}=require('./exe-mapping-voltage-gradient/experiment/simulation/js/main.js'); console.log(solveInsulatorString(5, 76.2, 0.12));"
  ```
