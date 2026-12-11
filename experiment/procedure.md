# Procedure

1. Open the **Simulation** module from the left experiment menu.
2. Set the baseline 132 kV transmission line configuration ($n = 5$ discs, $V = 76.2\text{ kV}$ phase-to-ground, $K = 0.12$) and click **Calculate**.
3. Inspect the 2D suspension insulator schematic, noting the voltage drop across each disc from tower end (Disc 1) to conductor end (Disc 5).
4. Select the `0.00 (Ideal)` preset for $K$ to verify equal voltage distribution ($v_i = V/n$, $\eta = 100\%$) and linear cumulative node potential.
5. Enable **Compare**, click **Pin Current Case**, then adjust $K$ (e.g. `0.25`) or change disc count $n$ to compare stress concentration across both the **2D Voltage Distribution Graph** and **Cumulative Voltage Profile Graph**.
6. Review the **Results Table** inside the simulation (or **Results and Observations** section) to verify $\sum v_i = V$ and export CSV data if needed.
