# Theory

## Physical Mechanism
A suspension insulator string consists of $n$ identical porcelain or toughened glass discs connected in series with galvanized steel cap-and-pin links. Under AC steady-state excitation, each disc exhibits self-capacitance $C$ between its metal cap and pin, while each intermediate pin exhibits stray shunt capacitance $C_1$ to the grounded steel tower.

Shunt capacitive currents leak from intermediate junctions toward the tower, causing the charging current through each disc to increase progressively from the tower end (Disc 1) toward the conductor end (Disc $n$). Consequently, the line-end disc carries the largest voltage drop.

## Mathematical Model (Nodal KCL Analysis)
Let $K = C_1 / C$, with boundary conditions $V_0 = 0\text{ kV}$ (tower ground) and $V_n = V\text{ kV}$ RMS (phase conductor).

Applying KCL at intermediate node $i \in \{1, 2, \dots, n-1\}$:
$$-V_{i-1} + (2 + K)V_i - V_{i+1} = 0$$

- **Individual disc voltage:** $v_i = V_i - V_{i-1}$
- **Voltage conservation:** $\sum_{i=1}^{n} v_i = V_n - V_0 = V$
- **String efficiency:** $\eta = \dfrac{V}{n \cdot v_{\max}} \times 100\%$
