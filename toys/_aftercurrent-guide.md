```{=html}
<details open class="ac-chapter"><summary>01 · Reading the experiment</summary>
```

**Start with the seam.** In Counter-rotating spirals, place A and B on opposite sides of the seam, well away from the two cores. Each cell has two real voltage coordinates. Plot them as a point in the complex plane and draw a vector from the origin. Its length is amplitude. Its angle is phase. The two probes show two such vectors in real time.

A band moves because adjacent vectors reach similar angles at successive times. The cells stay fixed. Trace a loop around either core and the phase winds through a full turn. The two windings have opposite signs. That spatial sign is a different measurement from the sign of the angular velocity at a fixed probe.

**What to watch.** The bead on each probe follows phase, counterclockwise for increasing phase. Needle length saturates at amplitude 1.5. The short trace shows up to six simulation time units of the real component, with excursions clipped at $\pm1.4$. Use **Instruments → Measure** for numerical readings. Choose **Sound** for pitch derived from each local rotation rate. Start with the volume low.

**One diagnostic question.** Can both probes oscillate at the same frequency while the whole field has almost zero coherence? Yes. A traveling wave can span every angle exactly once per wavelength. Each vector turns at the same rate, but their vector sum vanishes. Sections 5 and 9 give the derivation and a way to recognize this case.

**Field controls.** The default crop fills the available window. Tall views turn the grid clockwise by a quarter turn. **Fit grid** shows every cell. With the field focused, Space toggles playback, arrows move the cursor and Enter applies the tool. H hides or restores the controls. The simulation continues behind this guide unless paused. Pause before opening Info to hold a reading.

**What the model represents.** This is a deterministic lattice of nonlinear oscillators with a complex state at each site. It is useful for studying amplitude regulation, pulling, injection locking, dispersion and pattern formation. The electrical interpretation is an I/Q state model. There is no specified transistor circuit, impedance, electromagnetic propagation speed or calibration to SI units. A displayed trace cannot establish current in amperes, energy in joules or a physical noise floor.

```{=html}
</details>
```

```{=html}
<details open class="ac-chapter"><summary>02 · Equations, signs and scaling</summary>
```

Let $j=(m,n)$ index an $N\times N$ grid with column first and row second. The imaginary unit is $i$. Time $t$, the cell spacing and the voltage scale are normalized. The state has $2N^2$ real degrees of freedom. Write

$$
z_j=x_j+i y_j=A_j e^{i\phi_j},
\qquad A_j=|z_j|.
$$

Define the **negative semidefinite** discrete Laplacian and the local forcing by

$$
\begin{aligned}
(Lz)_j&=\sum_{k\sim j}(z_k-z_j),\\
\omega_j&=\omega+\sigma\xi_j+\delta_j,\\
f_j(t)&=F c_j e^{i\omega_d t}.
\end{aligned}
$$

The exact continuous-time equation that the numerical solver approximates is

$$
\begin{aligned}
\dot z_j={}&(\mu+i\omega_j)z_j\\
 &-(1+i\beta)|z_j|^2z_j\\
 &+K(1+i\alpha)(Lz)_j+f_j(t).
\end{aligned}
$$

This is a driven, spatially heterogeneous lattice version of the cubic complex Ginzburg–Landau equation. Each uncoupled site is a Stuart–Landau oscillator. In the continuum literature the sign convention for the imaginary cubic coefficient varies. Here positive $\beta$ **reduces** angular frequency as amplitude grows. The convention for a positive rotation is $e^{+i\Omega t}$. See [Aranson and Kramer, §§ I–II](https://doi.org/10.1103/RevModPhys.74.99) for the continuum setting.

**Control dictionary**

- **Gain** $\mu$ is a small-signal amplitude growth rate. The cubic real term sets saturation. **Natural** $\omega$ is the common linear angular frequency. All angular rates are in radians per unit $t$.
- **Disorder** $\sigma$ multiplies a fixed seeded map $\xi_j=\sqrt{12}(U_j-1/2)$. An ideal uniform $U_j$ on $[0,1)$ gives zero mean and unit variance for $\xi_j$. A finite pseudorandom realization need not attain those moments exactly. The **Detune** brush writes $\delta_j$. Both contributions are static until edited or rebuilt.
- **Nonlinear** $\beta$ and **Reactive** $\alpha$ are dimensionless ratios of imaginary to real coefficients. **Coupling** $K\geq0$ is the real coupling rate per edge. There is no division by the number of neighbors.
- **Drive** $F$ sets a global forcing scale in normalized voltage per unit time. A nonzero complex weight $c_j$ selects the local drive magnitude and phase. Changing $F$ has no effect where $c_j=0$. All driven cells share **Drive** $\omega_d$.
- **Step** $\Delta t$ is the nominal simulation interval between samples. The solver may subdivide it. **Speed** changes the requested rate of simulated time relative to wall time.

**I/Q realization.** Put $X_j=(Lx)_j$, $Y_j=(Ly)_j$, $g_j=\mu-A_j^2$ and $\nu_j=\omega_j-\beta A_j^2$. Separating the quadratures gives

$$
\begin{aligned}
\dot x_j &=g_jx_j-\nu_j y_j
 +K(X_j-\alpha Y_j)+\Re f_j,\\
\dot y_j &=g_jy_j+\nu_j x_j
 +K(Y_j+\alpha X_j)+\Im f_j.
\end{aligned}
$$

The diagonal local terms provide amplitude feedback. The skew-symmetric pair rotates the state without directly changing its norm. The reactive coupling rotates each neighbor difference through a quarter turn before scaling it by $K\alpha$. For an electrical analogue these operations would require two integrators per site plus nonlinear gain, quadrature cross-coupling, summation and injection.

**Restoring dimensions.** Suppose an envelope voltage $V$ obeys a local equation with linear coefficient $g+i\Omega_0$, cubic coefficient $-(b+i b')$ and $b>0$. Set physical time $T=T_s t$ and $V=V_s z$, with $V_s=(bT_s)^{-1/2}$. Then

$$
\mu=gT_s,\qquad \omega=\Omega_0T_s,\qquad \beta=b'/b.
$$

A complex edge coefficient $D_r+iD_i$ becomes $K=T_sD_r$ and $\alpha=D_i/D_r$ for $D_r>0$. A physical forcing in volts per second scales by $T_s/V_s$. The simulation chooses no particular $T_s$. If $z$ is used as a baseband envelope, reconstructing a passband signal also requires an independently specified carrier.

```{=html}
</details>
```

```{=html}
<details open class="ac-chapter"><summary>03 · The isolated oscillator and its asymptotic phase</summary>
```

Set $K=F=0$. For $A>0$, multiply the equation by $e^{-i\phi}$ and take real and imaginary parts. With $P=A^2$,

$$
\begin{aligned}
\dot A&=(\mu-A^2)A,\\
\dot P&=2P(\mu-P),\\
\dot\phi&=\omega_j-\beta P.
\end{aligned}
$$

**Startup and saturation.** At the origin the real two-state Jacobian has eigenvalues $\mu\pm i\omega_j$. For $\omega_j\ne0$ the crossing at $\mu=0$ is a supercritical Hopf bifurcation of this normal form. The origin decays exponentially for $\mu<0$ in the small-signal limit. For $\mu>0$ it is unstable, yet an exactly zero initial state stays zero in the unforced isolated equation. An impulse can start it.

For $P_0>0$ the exact transient is

$$
P(t)=
\begin{cases}
\displaystyle\frac{\mu P_0 e^{2\mu t}}
{\mu+P_0(e^{2\mu t}-1)},&\mu\ne0,\\[6pt]
\displaystyle\frac{P_0}{1+2P_0t},&\mu=0.
\end{cases}
$$

At positive gain the attracting radius is $A_*=\sqrt{\mu}$. Linearizing the radial equation gives $\dot{\Delta A}=-2\mu\,\Delta A$ and a small-signal amplitude time constant $1/(2\mu)$. The tangential direction is neutral. The steady angular frequency is

$$
\Omega_*=\omega_j-\beta\mu .
$$

At $\Omega_*=0$ the invariant circle consists of equilibria. Otherwise the orbit has period $2\pi/|\Omega_*|$. A negative $\Omega_*$ reverses rotation. Inspect the sign in Measure because a real-valued spectrum alone loses it.

**AM-to-PM conversion.** Since $\frac{d}{dt}\ln A=\mu-A^2$, integration gives the unwrapped phase exactly.

$$
\phi(t)-\phi(0)=\Omega_* t+
\beta\ln\frac{A(t)}{A(0)}.
$$

Thus a purely radial kick can leave a permanent phase displacement even after amplitude has fully recovered. Define the asymptotic phase for $\mu>0$ by

$$
\theta=\phi-\beta\ln(A/A_*).
$$

On every nonzero unforced trajectory $\dot\theta=\Omega_*$. Equal-$\theta$ curves are isochrons. Two initial states on the same isochron converge to the same moving point on the attracting circle. The probes use the geometric angle $\phi$, which can transiently disagree with $\theta$.

**A quantitative check.** Start in Spiral formation, set $K=F=\sigma=0$ and leave $\mu=1$, $\omega=2$, $\beta=0.8$. Away from zero, $A_*=1$, $\Omega_*=1.2$, the period is approximately $5.236$, and the amplitude time constant is $0.5$. At the same phase, changing the radius from 1 to 1.1 changes the asymptotic phase by $-0.8\ln(1.1)\approx-0.07625$ rad. This is deterministic amplitude-to-phase conversion.

```{=html}
</details>
```

```{=html}
<details open class="ac-chapter"><summary>04 · Coupling, power balance and boundaries</summary>
```

Let $\Delta_{kj}=\phi_k-\phi_j$ and $b_j=f_j e^{-i\phi_j}$. Resolving the complex coupling into radial and tangential components gives, for $A_j>0$,

$$
\begin{aligned}
\dot A_j &= (\mu-A_j^2)A_j+\Re b_j\\
&\quad+K\sum_{k\sim j}\big[
 A_k\cos\Delta_{kj}-A_j\\
&\hspace{7em}-\alpha A_k\sin\Delta_{kj}\big],\\
\dot\phi_j&=\omega_j-\beta A_j^2+\frac{\Im b_j}{A_j}\\
&\quad+K\sum_{k\sim j}\left[
 \frac{A_k}{A_j}\sin\Delta_{kj}\right.\\
&\hspace{4em}\left.+\alpha\left(\frac{A_k}{A_j}
 \cos\Delta_{kj}-1\right)\right].
\end{aligned}
$$

A phase gradient can change amplitude, which in turn changes frequency through $\beta$. Replacing every $A_j$ by the same constant eliminates that feedback. Near a core, division by a small $A_j$ also makes a phase-only description ill-conditioned. The solver advances Cartesian coordinates even there.

**A global balance law.** Let $S=N^2$, $Q=S^{-1}\sum_j |z_j|^2$ and let $E$ contain each undirected edge once. The identity

$$
\sum_j\bar z_j(Lz)_j=-\sum_{\{j,k\}\in E}|z_k-z_j|^2
$$

follows by adding the two directed contributions from each edge. Taking the real part of $\sum_j\bar z_j\dot z_j$ yields

$$
\begin{aligned}
\frac{S}{2}\dot Q={}&\mu S Q-\sum_j|z_j|^4\\
&-K\sum_{\{j,k\}\in E}|z_k-z_j|^2\\
&+\sum_j\Re(\bar z_j f_j).
\end{aligned}
$$

Real coupling removes total squared amplitude whenever connected neighbors differ and $K>0$. Reactive coupling can redistribute amplitude locally, but its direct contribution to this global sum is zero. It still affects the future dissipation by changing the field. Injection can supply or remove squared amplitude depending on relative phase. The balance describes a normalized state norm. Converting it to electrical power requires a physical model.

For $f=0$, the inequality $\langle |z|^4\rangle\ge Q^2$ gives $\dot Q\le2Q(\mu-Q)$. If $Q$ exceeds both zero and $\mu$, it must decrease in the exact dynamics. This bound concerns the spatial mean. It does not cap every cell at $\sqrt{\mu}$.

**Boundary conditions.** Periodic edges wrap, producing a discrete torus. For insulated boundaries a missing neighbor is replaced by the boundary cell itself. Its difference contribution is zero. A corner then has two active neighbors. A spatially constant state lies in the nullspace of either Laplacian.

With physical pitch $a$, the stencil on a smooth interior field expands as

$$
Lz=a^2\nabla^2z+\frac{a^4}{12}
(\partial_x^4z+\partial_y^4z)+O(a^6).
$$

Increasing $N$ at fixed $K$ changes the domain measured in cells. To refine a fixed physical domain with fixed diffusivity, $K$ would have to scale as $a^{-2}$ and the drive, disorder and initial maps would need consistent spatial resampling. **Rebuild lattice** does not impose this rescaling.

```{=html}
</details>
```

```{=html}
<details open class="ac-chapter"><summary>05 · Spatial modes, dispersion and traveling waves</summary>
```

Use a spatial Fourier mode $e^{i\mathbf q\cdot\mathbf j}$ on a periodic grid with $q_\ell=2\pi k_\ell/N$. Each opposing neighbor pair contributes $2\cos q_\ell-2$. Hence $L$ has eigenvalue $-\lambda(\mathbf q)$, where

$$
\lambda=4\sin^2(q_x/2)+4\sin^2(q_y/2).
$$

The band is $0\le\lambda\le8$. A checkerboard alternates sign in both directions and attains 8 on an even periodic grid. For the insulated stencil the one-dimensional eigenvectors are $\cos[\pi k(m+1/2)/N]$, $k=0,\ldots,N-1$. Use products of these vectors in two dimensions and replace $q_\ell$ above by $\pi k_\ell/N$.

**Small signals near zero.** Assume uniform $\omega_j=\omega$, no drive and small amplitudes. Every eigenmode initially evolves as $e^{s_\lambda t}$ with

$$
s_\lambda=\mu-K\lambda+i(\omega-K\alpha\lambda).
$$

The real part sets growth or decay. Reactive coupling splits the frequencies of different spatial modes. Doubling a short wavelength does not follow the continuum $|\mathbf q|^2$ rule exactly, because the sine dispersion becomes appreciable near the grid cutoff.

**Finite-amplitude traveling waves.** For a uniform unforced periodic lattice, substitute

$$
z_j=A_q\exp[i(\mathbf q\cdot\mathbf j+\Omega_q t+\phi_0)].
$$

The cubic term stays in the same mode because $|z_j|$ is constant. Matching real and imaginary parts gives the exact nonlinear dispersion relation

$$
\begin{aligned}
A_q^2 &=\mu-K\lambda>0,\\
\Omega_q&=\omega-\beta A_q^2-K\alpha\lambda\\
&=\omega-\beta\mu+K(\beta-\alpha)\lambda .
\end{aligned}
$$

Existence does not guarantee stability. A nonzero periodic mode can have exactly $R=0$ even though every cell has the same amplitude and frequency. An insulated cosine eigenvector generally lacks constant magnitude, so its cubic term generates additional modes.

**Direction matters.** With the plus sign in $\mathbf q\cdot\mathbf j+\Omega_q t$, constant-phase contours satisfy $\mathbf q\cdot\mathbf v=-\Omega_q$. Their normal velocity is $-\Omega_q\mathbf q/|\mathbf q|^2$ for nonzero $\mathbf q$. This is a phase velocity. It is neither the velocity of a tracer in Electric Nebula nor a measured speed of information transfer.

**Worked spatial mode.** Take $N=64$, $(k_x,k_y)=(8,0)$, $\mu=1$, $K=0.5$, $\omega=2$, $\beta=0.8$ and $\alpha=0$. There are eight cells per wavelength. The stencil gives $\lambda=2-\sqrt2$, $A_q^2=1/\sqrt2$ and $\Omega_q\approx1.434315$. Crystal should place the peak at $(8,0)$ for the stated complex exponential. A real-only image of its first quadrature would show both signs of the wave vector.

```{=html}
</details>
```


```{=html}
<details open class="ac-chapter"><summary>06 · Stability of the synchronous orbit</summary>
```

This calculation assumes identical frequencies, no drive, $\mu>0$ and a connected undirected lattice. It tests the **uniform** oscillation. A spiral, a driven equilibrium and a finite-wave-number traveling wave require their own linearizations.

Write a small fractional perturbation in the rotating frame,

$$
z_j=\sqrt{\mu}\,e^{i(\omega-\beta\mu)t}(1+u_j+i v_j).
$$

To first order $u$ is fractional amplitude error and $v$ is phase error in radians. The identity $|1+u+iv|^2=1+2u+O(u^2+v^2)$ leaves a radial restoring term $-2\mu u$ and a phase shear $-2\beta\mu u$. Project onto a real spatial eigenvector of $-L$ and define $d=K\lambda$. The perturbation obeys

$$
\frac{d}{dt}\begin{bmatrix}u\\v\end{bmatrix}
=
\underbrace{\begin{bmatrix}
-2\mu-d & \alpha d\\
-2\beta\mu-\alpha d & -d
\end{bmatrix}}_{J_\lambda}
\begin{bmatrix}u\\v\end{bmatrix}.
$$

Its trace and determinant are

$$
\begin{aligned}
\operatorname{tr}J_\lambda&=-2(\mu+d),\\
\det J_\lambda&=d\,[2\mu(1+\alpha\beta)
 +(1+\alpha^2)d].
\end{aligned}
$$

The two growth exponents are

$$
s_\pm=-(\mu+d)\pm
\sqrt{\mu^2-2\alpha\beta\mu d-\alpha^2 d^2}.
$$

At $d=0$ they are $0$ and $-2\mu$. A uniform phase shift is neutral because the unforced equation is invariant under global phase rotation. For $d>0$ the trace is negative. A negative determinant therefore implies one growing real mode. A complex-conjugate pair has negative real part.

**Finite-grid instability test.** For $K>0$, a nonuniform mode grows precisely when

$$
1+\alpha\beta<0,\qquad
0<K\lambda<\frac{-2\mu(1+\alpha\beta)}{1+\alpha^2}.
$$

The smallest positive $\lambda$ is $4\sin^2(\pi/N)$ for periodic boundaries and $4\sin^2(\pi/(2N))$ for insulated boundaries. If even that mode lies above the band, the finite lattice has no growing mode of this kind. At the upper endpoint one exponent is zero. At $K=0$ the cells have independent neutral phases.

For $d\ll\mu$, expansion of the slow branch gives

$$
s_+=-(1+\alpha\beta)d
-\frac{\alpha^2(1+\beta^2)}{2\mu}d^2+O(d^3).
$$

The first coefficient gives the Benjamin–Feir–Newell long-wave criterion in this sign convention. At $1+\alpha\beta=0$ the next term still damps sufficiently small nonzero modes. The exact lattice result above retains the finite stencil spectrum. Compare the continuum discussion in [Aranson and Kramer](https://doi.org/10.1103/RevModPhys.74.99).

**Small-signal transfer matrix.** An ECE measurement often starts with a known perturbation and asks how much AM and PM it produces. Resolve a small additive voltage-rate input into the rotating reference frame, divide by $\sqrt{\mu}$ and project it onto the same spatial eigenvector. Call these radial and tangential inputs $b_r,b_t$. For zero initial perturbation, the Laplace transforms satisfy

$$
\begin{aligned}
\begin{bmatrix}U\\V\end{bmatrix}
&=(sI-J_\lambda)^{-1}
\begin{bmatrix}B_r\\B_t\end{bmatrix},\\
\mathcal D(s)&=s^2+2(\mu+d)s+\det J_\lambda,\\
\frac{U}{B_r}\bigg|_{B_t=0}&=\frac{s+d}{\mathcal D(s)},\\
\frac{V}{B_r}\bigg|_{B_t=0}&=-\frac{2\beta\mu+\alpha d}{\mathcal D(s)},\\
\frac{U}{B_t}\bigg|_{B_r=0}&=\frac{\alpha d}{\mathcal D(s)},\\
\frac{V}{B_t}\bigg|_{B_r=0}&=\frac{s+2\mu+d}{\mathcal D(s)}.
\end{aligned}
$$

Here $U$ is fractional amplitude and $V$ is phase in radians. For the uniform mode $d=0$, the denominator factors as $s(s+2\mu)$. The radial response reduces to a single pole $1/(s+2\mu)$. The tangential response is an integrator $1/s$. A small common angular-frequency perturbation enters as $b_t=\delta\omega(t)$, which recovers the familiar frequency-to-phase integration law.

For an initial radial displacement $u(0^+)=\epsilon$, $v(0^+)=0$ in that mode, the free response is

$$
\begin{aligned}
u(t)&=\epsilon e^{-2\mu t},\\
v(t)&=-\beta\epsilon(1-e^{-2\mu t}).
\end{aligned}
$$

The final shift $-\beta\epsilon$ is the linearization of $-\beta\ln(1+\epsilon)$ from section 3. Thus the phase integrator retains a displacement after the amplitude pole has settled. At nonzero spatial frequency, reactive coupling also converts tangential excitation back into amplitude. A local impulse excites many spatial modes at once. To measure one transfer function, the excitation and readout must be projected onto its eigenvector. A single point measurement generally combines their responses.

**Turbulence preset.** Here $\mu=1$, $\alpha=2$, $\beta=-2$ and $K=0.35$. The coefficient $1+\alpha\beta=-3$ and the unstable band of the uniform reference orbit is $0<d<1.2$. For $\lambda=2$, $d=0.7$ and $s_+=-1.7+\sqrt{4.64}\approx0.454$. The preset actually starts with randomized phases. The analysis predicts a vulnerability of synchrony. It cannot establish chaos in the nonlinear trajectory.

```{=html}
</details>
```

```{=html}
<details open class="ac-chapter"><summary>07 · Phase reduction and injection locking</summary>
```

**Weakly coupled clocks.** Collect coupling and forcing into $p_j=K(1+i\alpha)(Lz)_j+f_j$. Differentiating the isochron phase from section 3 gives the exact identity for $A_j>0$ and $\mu>0$,

$$
\begin{aligned}
\dot\theta_j &= \omega_j-\beta\mu\\
&+\frac{\Im(p_j e^{-i\phi_j})
 -\beta\Re(p_j e^{-i\phi_j})}{A_j}.
\end{aligned}
$$

The real projection contributes because amplitude errors shift the eventual phase. With small forcing and coupling relative to radial recovery, after the amplitude transient, use $A_j\simeq\sqrt\mu$ and $\phi_j\simeq\theta_j$ in the perturbation. With $f=0$ the result to first order is

$$
\begin{aligned}
\dot\theta_j &\simeq\omega_j-\beta\mu
 +K\sum_{k\sim j}H(\theta_k-\theta_j),\\
H(\delta)&=(1+\alpha\beta)\sin\delta\\
&\quad+(\alpha-\beta)(\cos\delta-1).
\end{aligned}
$$

The slope $H'(0)=1+\alpha\beta$ agrees with the linear stability calculation. The even part shifts a pair's common frequency. It cancels from the difference equation of two reciprocally coupled identical-strength sites. In a general network, nodes need not receive equal even contributions. See [Nakao on phase reduction](https://arxiv.org/abs/1704.03293).

For an isolated **two-site** link with equal coupling in both directions and $\delta=\theta_2-\theta_1$, the reduced difference equation is

$$
\dot\delta\simeq\omega_2-\omega_1
 -2K(1+\alpha\beta)\sin\delta.
$$

For nonzero effective coupling a stable fixed point exists inside $|\omega_2-\omega_1|<2K|1+\alpha\beta|$ on the branch with $K(1+\alpha\beta)\cos\delta>0$. Probes A and B on the full grid generally receive inputs from other cells, so this two-site inequality is a comparison case.

**Exact local drive equation.** Set $K=0$, fix a nonzero drive weight $c_j=|c_j|e^{i\psi}$ and write $w=z_j e^{-i(\omega_d t+\psi)}$, $B=F|c_j|$ and $\Delta=\omega_j-\omega_d$. The rotating frame gives

$$
\dot w=(\mu+i\Delta)w-(1+i\beta)|w|^2w+B.
$$

A constant $w$ corresponds to a response at the drive frequency. Eliminating its angle gives a cubic in $P=|w|^2$,

$$
\begin{aligned}
B^2&=G(P),\\
G(P)&=P[(P-\mu)^2+(\Delta-\beta P)^2].
\end{aligned}
$$

For $B>0$ the response phase relative to the injected signal is $\operatorname{atan2}(\Delta-\beta P,P-\mu)$. Finding a positive root alone does not establish stable locking. The two-dimensional rotating-frame Jacobian satisfies

$$
\begin{aligned}
\operatorname{tr}J &=2\mu-4P,\\
\det J &= G'(P)\\
 &=3(1+\beta^2)P^2-4(\mu+\beta\Delta)P\\
 &\quad+\mu^2+\Delta^2 .
\end{aligned}
$$

A hyperbolic root is asymptotically stable when the trace is negative and the determinant positive. Multiple positive roots can coexist. A zero determinant or a zero trace with positive determinant requires further bifurcation analysis.

**Weak injection.** For $\mu>0$, $B\ll\mu^{3/2}$ and drive close to the free-running frequency, put $\eta=\theta-\omega_dt-\psi$. To leading order,

$$
\dot\eta\simeq \Omega_*-\omega_d
-\frac{B}{\sqrt{\mu}}(\sin\eta+\beta\cos\eta).
$$

The locking half-width is approximately $B\sqrt{1+\beta^2}/\sqrt\mu$ in angular frequency. This shifted sine law is an Adler-type approximation. It fails near zero amplitude and may miss strong-drive multistability. See [Adler's oscillator locking analysis](https://doi.org/10.1109/JRPROC.1946.229930).

**Why the interference experiment differs.** Wave interference has $\mu=-0.005$. Its undriven cells decay. For weak signals on a uniform grid, the complex transfer from a modal force of frequency $\omega_d$ to the corresponding voltage is

$$
H_\lambda(i\omega_d)=
\frac{1}{K\lambda-\mu+i(\omega_d-\omega+K\alpha\lambda)}.
$$

The drive weights from two sources add as complex modal coefficients. A mode can be suppressed by opposite contributions even at a transfer peak. The full simulation includes cubic saturation, so linear superposition is only a small-signal prediction.

```{=html}
</details>
```

```{=html}
<details open class="ac-chapter"><summary>08 · Spatial phase, defects and the brush operators</summary>
```

**Winding.** Phase lives on a circle. A jump from $179^\circ$ to $-179^\circ$ can represent a forward step of $2^\circ$. Traverse one elementary four-cell loop right, down, left, up in grid coordinates. For successive phases $\phi_0,\dots,\phi_3$ with $\phi_4=\phi_0$, compute

$$
W=\operatorname{round}\left[
\frac{1}{2\pi}\sum_{\ell=0}^3
\operatorname{wrap}(\phi_{\ell+1}-\phi_\ell)\right].
$$

Wrap subtracts or adds $2\pi$ for differences strictly outside $[-\pi,\pi]$. The displayed sign follows this clockwise loop convention. With a right-handed Cartesian plot whose vertical axis increases upward, a counterclockwise traversal reverses the sign. That spatial sign alone cannot establish the temporal rotation rate.

For a continuous nonzero field on a simply connected patch, a contractible loop has zero winding. A nonzero resolved loop therefore suggests a zero inside the patch for a compatible continuous interpolation. On a sampled grid, a core can sit between sites. A phase step near $\pi$ is ambiguous, and several subcell defects can be missed. If any corner has $A\le10^{-5}$ the code omits the loop. The readout counts positive and negative **detected loops**, not a certified count of continuous zeros.

For periodic boundaries, if all loops are valid and resolved, each directed edge cancels its reverse in the sum of windings. Net charge is then zero. Open edges, omitted loops or ambiguous sampling complicate this check. Opposite defects can be created and annihilated together without changing net charge.

**Local phase current.** For a smooth field $\Im(\bar z\nabla z)=A^2\nabla\phi$. A directed grid edge has the analogue

$$
J_{jk}=\Im(\bar z_jz_k)=A_jA_k\sin(\phi_k-\phi_j).
$$

It is antisymmetric. The reactive coupling contribution to $\tfrac12\frac{d}{dt}|z_j|^2$ is $-K\alpha\sum_kJ_{jk}$. The tracer renderer combines a discrete phase current with a perpendicular component. It can show motion even for $\alpha=0$, when this reactive transfer is zero. Tracer speed is a visual choice.

**Brush definitions.** Let $d$ be distance to the selected cell in grid units, $r$ the radius, $s$ the signed strength and $\psi$ the brush phase. For $d<r$ the ordinary brush weight is

$$
w(d)=\frac{s}{2}[1+\cos(\pi d/r)].
$$

Outside the disk the state is untouched. The painted footprint clips at a grid edge even when subsequent evolution uses periodic neighbors.

- **Impulse** adds $w e^{i\psi}$ to $z$. It is a state jump. Its radial and angular effects depend on the previous phase.
- **Drive** writes $c_j=w e^{i\psi}$. **Detune** writes $\delta_j=w$. Repainting replaces the corresponding map entry. A negative drive weight is equivalent to a phase shift of $\pi$.
- **Erase** clears the detuning and drive weights inside the disk, including preset values. It preserves the seeded disorder and the instantaneous voltage.
- **Vortex pair** multiplies the local state by a tapered complex factor. The nominal half-separation is $g=0.33r$. In brush-aligned coordinates $(u,v)$ about the half-cell shifted center, the angular imprint uses
  $\chi=\operatorname{atan2}(-2gv,u^2+v^2-g^2)$.
  This is the argument of a product of two oppositely wound complex factors. The sign of strength chooses handedness. Its magnitude controls additional radial twist. A hyperbolic tangent suppresses amplitude near each core and a smooth taper returns the factor to unity at the disk edge. A small radius, a boundary or pre-existing defects can change the measured count. Multiplication cannot excite a field that is identically zero.

```{=html}
</details>
```

```{=html}
<details open class="ac-chapter"><summary>09 · Synchronization, probe metrology and sound</summary>
```

**Readout conventions.** In System, $\omega$ denotes the nominal linear coefficient. In Measure, the probe's $\omega$ readout is the instantaneous geometric phase rate. The displayed $\delta\omega$ combines $\sigma\xi_j+\delta_j$. Nonlinear pulling, coupling and forcing enter the instantaneous rate but do not enter that detuning readout.

For $z=x+iy$, $\bar z\dot z=A\dot A+iA^2\dot\phi$. The probes use the actual differential equation evaluated at the sampled state. This avoids differencing wrapped angles.

$$
\dot A=\frac{x\dot x+y\dot y}{A},\qquad
\dot\phi=\frac{x\dot y-y\dot x}{A^2}.
$$

The phase and angular frequency are suppressed for $A\le10^{-5}$. Just above that threshold even small perturbations can produce rapid phase excursions. Moving a probe changes the sampled site. The reading is a local time derivative at that site, not the derivative along the moving probe trajectory.

The wrapped angular separation is

$$
\Delta\phi=\arg(z_A\bar z_B).
$$

Info displays degrees, while Measure uses radians. Moving through the branch cut produces an apparent jump of nearly $2\pi$. To estimate mean frequency difference from a phase record, sum successive wrapped increments only if each actual increment is below $\pi$ in magnitude and both phases remain defined. Bounded unwrapped separation indicates phase locking over the observation interval. Equal mean rates alone do not exclude slips.

**Global coherence.** With $\mathcal V=\{j:A_j>10^{-5}\}$ and $M=|\mathcal V|$, the displayed order parameter is

$$
R=\left|\frac1M\sum_{j\in\mathcal V}e^{i\phi_j}\right|.
$$

It is undefined at $M=0$. For $M>0$ each valid cell receives equal weight. This differs from $|\langle z\rangle|$, which weights by amplitude. The averages $\langle A\rangle$ and $\langle A^2\rangle$ include every site. A large $R$ measures angular agreement at that instant. It does not require equal amplitudes. See [Acebrón et al. on coupled phase oscillators](https://doi.org/10.1103/RevModPhys.77.137).

For independent uniform phases, expanding the squared phasor sum gives $\mathbb E[R^2]=1/M$ because off-diagonal terms average to zero. The Synchronization preset deliberately samples a narrower span, approximately $[-2.7,2.7)$ rad. Its population mean phasor has magnitude $\sin(2.7)/2.7\approx0.1583$. Compare the observed growth against that biased initial condition rather than a zero baseline.

**Sound.** The left and right tone generators follow A and B respectively in Stereo. For **t / second** set to $s_a$,

$$
f_{\rm audio}=\frac{s_a}{2\pi}|\dot\phi|\quad\text{Hz}.
$$

With $s_a=1000$, the isolated $1.2$ rad per unit $t$ example gives $190.99$ Hz. Opposite phase rates of equal magnitude give the same pitch. The tone oscillators have their own phases. Relative acoustic phase does not reproduce the electrical phase meter.

Pitch and gain targets are smoothed with time constants of 18 ms and 12 ms. Gain scales with $\min(1,A)$ before stereo compression. Invalid frequencies and frequencies outside $20\le f<\min(18000,0.45 f_s)$ Hz are muted, where $f_s$ is the audio sample rate. The frequency command updates with displayed samples. The audio synthesizes a new tone from the readings.

```{=html}
</details>
```


```{=html}
<details open class="ac-chapter"><summary>10 · Temporal spectra and the spatial DFT</summary>
```

**Scope records.** Each nominal step records the two probe states. The real, imaginary and amplitude traces are $x$, $y$ and $\sqrt{x^2+y^2}$. A pure rotating phasor has sinusoidal quadratures but constant amplitude. Its amplitude spectrum after mean removal can be essentially empty. The phase portrait plots $y$ against $x$ and preserves the direction of rotation through time ordering.

A probe move, a change of coefficients or a brush event can mix different operating conditions in one record. Leave probes fixed and wait for a new full window after a change. **Freeze** holds plot history while the simulation and instantaneous readouts can continue. Use **Pause** to stop integration. Changing $\Delta t$ clears history.

**What the temporal FFT computes.** Let $M_t$ be the available number of samples within the selected window. For $M_t\ge16$ the transform uses the most recent $L=2^{\lfloor\log_2 M_t\rfloor}$ samples of the selected scalar signal. The sample times are separated by $\Delta t$. The last and first samples are $(L-1)\Delta t$ apart, while the DFT period is $L\Delta t$.

The implementation subtracts the arithmetic mean before applying a symmetric Hann window. With sample index $r$,

$$
\begin{aligned}
w_r&=\tfrac12-\tfrac12\cos\frac{2\pi r}{L-1},\\
X_k&=\sum_{r=0}^{L-1}w_r(x_r-\bar x)
 e^{-i2\pi kr/L},\\
f_k&=\frac{k}{L\Delta t},\qquad 0\le k\le L/2.
\end{aligned}
$$

The last bin is Nyquist, $1/(2\Delta t)$. Frequencies above Nyquist fold into the displayed interval. Solver substeps do not increase the probe sampling rate. For real signals positive and negative rotations have the same magnitude spectrum.

**Amplitude calibration.** The displayed ordinate is $4|X_k|/L$. The symmetric Hann sum is $(L-1)/2$, so the exact coherent-gain correction for a well-separated interior sinusoid would use $4/(L-1)$ instead. Ignoring leakage from its negative-frequency image, a bin-centered unit sinusoid therefore reads approximately $(L-1)/L$. DC and Nyquist have no distinct mirrored partner. The display applies the same factor to those endpoints. A power spectral density estimate would require a different normalization.

Mean subtraction before tapering need not make the windowed DC bin vanish. The peak detector selects the largest displayed bin, including DC and Nyquist, without interpolation. A zero record returns the first bin by tie breaking. The log option uses $20\log_{10}(\max(10^{-6},4|X_k|/L))$ with a floor of $-120$ dB relative to one normalized amplitude unit.

**Leakage and bandwidth.** A time window convolves the signal spectrum with its own spectrum. With the Hann taper the equivalent noise bandwidth in bins is

$$
\mathrm{ENBW}=\frac{L\sum_r w_r^2}{(\sum_r w_r)^2}
=\frac{3L}{2(L-1)}.
$$

Multiply this number by $\Delta f$ for bandwidth in cycles per unit time. The main lobe spans roughly four bins between its first zeros for large $L$. Bin spacing alone does not give the separability of two tones. See [Harris on DFT windows](https://doi.org/10.1109/PROC.1978.10837).

**Worked FFT check.** At $\Delta t=0.05$ and window 40, the nominal window holds 800 samples. Once full it yields $L=512$, $\Delta f=0.0390625$ and Nyquist 10. For $\Omega_*=1.2$, the true cyclic frequency is $0.190986$ and the nearest bin is $k=5$, or $0.1953125$. The apparent disagreement with the phase derivative is expected. Doubling the window to 80 gives $L=1024$ and halves the bin spacing.

**Crystal.** This is a two-dimensional transform of the instantaneous **complex field**, with no spatial mean removal or taper. The convention is

$$
Z_{kl}=\sum_{m,n=0}^{N-1} z_{mn}
 \exp[-i2\pi(km+ln)/N].
$$

The image shifts DC to the center and scales $\ln(1+|Z_{kl}|)$ by its frame maximum before intensity and contrast. A bright center represents a large complex sum. The complex spatial mean is $Z_{00}/N^2$. A uniform phase field with equal amplitudes has only DC. A complex traveling wave can have just one nonzero off-center bin. Conjugate symmetry is guaranteed only for a real input.

The peak readout uses signed integer indices in $[-N/2,N/2-1]$. The spatial frequency vector is $(k,l)/N$ cycles per cell. Its reciprocal magnitude gives the reported wavelength $N/\sqrt{k^2+l^2}$ in cells. At DC the wavelength is infinite. At an all-zero field the dominant index has no physical meaning. The symbol $\lambda$ on this readout denotes wavelength, whereas $\lambda$ in sections 5–7 denotes the eigenvalue of $-L$.

A useful normalization check follows from Parseval's identity,

$$
\frac{1}{N^2}\sum_{m,n}|z_{mn}|^2
=\frac{1}{N^4}\sum_{k,l}|Z_{kl}|^2.
$$

Use linear transform magnitudes for this check. Pixel values have undergone nonlinear compression. If the solver uses insulated edges, the DFT still periodically extends the snapshot and can introduce edge leakage. The cosine basis in section 5 diagonalizes that boundary condition.

```{=html}
</details>
```

```{=html}
<details open class="ac-chapter"><summary>11 · Initial conditions, experiments and rendering</summary>
```

**Coordinate system.** For zero-based cell indices define $u=(m+1/2)/N-1/2$, $v=(n+1/2)/N-1/2$. The seed generates static disorder and, for two presets, initial phases. It uses the 32-bit recurrence

$$
\begin{aligned}
a_r&=1664525s_r+1013904223,\\
s_{r+1}&=a_r\bmod 2^{32},\\
U_r&=s_{r+1}/2^{32}.
\end{aligned}
$$

The standard seed is 7021. Changing it can have no visible effect if the phases are analytic and $\sigma=0$. The finite grid, the initial field and the coefficient maps are all part of an experiment.

**Counter-rotating spirals.** Define $r_\pm=\sqrt{(u\pm0.22)^2+v^2}$ and $r=\min(r_+,r_-)$. With $\arg$ denoting the principal complex argument,

$$
\begin{aligned}
A(0)&=\tanh(Nr/2),\\
\phi(0)&=\arg(u+0.22+iv)\\
&\quad-\arg(u-0.22+iv)-65r,\\
\delta&=0.09\tanh(30u).
\end{aligned}
$$

The angular terms seed opposite charges and the radial term imposes an initial phase gradient. The seam is also where the nearest-core choice changes. With $K=F=\sigma=0$ the two far sides would approach angular rates near $1.2\pm0.09$ under the preset local coefficients. Coupling and the core amplitude depression modify the observed rates.

**Spiral formation.** A single core starts at the center with $r=\sqrt{u^2+v^2}$, the same amplitude taper and $\phi(0)=\arg(u+iv)-65r$. There is no preset detuning. This makes a convenient isolated-oscillator benchmark after disabling coupling and forcing. The initial spiral is imposed. The subsequent dynamics determine whether it persists.

**Vortex ring.** The eight centers lie at radius 0.2 and angles $(k+1/2)\pi/4$ for $k=0,\ldots,7$. Alternating signs weight their arguments in the phase sum. The nearest distance $r$ sets the same amplitude taper and an extra phase of $-49r$. The detuning is $0.24\sin(4\arg(u+iv))\min(1,8|u+iv|)$. Count the charges before and after a disturbance. Their locations and lifetimes are outputs.

**Synchronization.** Periodic boundaries, $K=0.75$, $\sigma=0.035$ and $\alpha=\beta=0$ start from unit amplitude with the phase distribution in section 9. Try the same seed at two coupling strengths. Measure the time series of $R$ and the phase difference between distant cells. Local order can precede global agreement.

**Wave interference.** The field starts at zero. Two disks of radius 2.6 cells have $c_j=1$, with centers displaced horizontally by $\pm\min(12,0.15N)$ cells from the grid center. Here $\omega=2$, $\omega_d=1.55$, $K=1.5$, $\alpha=2$, $\beta=0$, $\mu=-0.005$ and $F=1$. For weak forcing the modal detuning vanishes near $\lambda=(2-1.55)/(1.5\cdot2)=0.15$. Damping also varies with $\lambda$, so zero modal detuning alone does not determine the strongest response.

**Turbulence.** Uniformly distributed initial angles over a full turn, unit amplitude and periodic edges excite many modes. The preset name describes a target regime. Establishing deterministic chaos requires more evidence than a broad spectrum, moving defects or an irregular image.

**How to read the pixels.** For Flow, the palette coordinate is the fractional part of $(\phi+\phi_{\rm offset})/(2\pi)+1/2$. Calling that coordinate $p$, the brightness input is $A[0.72+0.28\cos(2\pi p)]$. For Storm it is $0.35|\dot z|$. With nonnegative input $b$, the blend level is $\min(1,I b)^C$ for intensity $I$ and contrast $C$. Clipping can make different amplitudes look identical.

The four illustrative views add optical transformations. Electric Nebula combines quadrature contours, texture and phase-current tracers. Liquid Electricity uses a directional slope for relief. Mathematical Hallucination folds space into mirrored sectors. Living Circuitry quantizes local phase-gradient directions. On the GPU path these four renderers use a sampled field of at most $96\times96$ sites. The CPU path uses its native lattice. Defect counts and the numerical probes use the solver grid. The folded view and Crystal disable direct painting.

Persistence blends successive images in display time. Its effective duration changes with frame rate. Tracer trajectories, glow, interpolation and camera cropping do not enter the voltage equation. The cropped display and the full-lattice statistics can therefore tell different parts of the same story.

```{=html}
</details>
```

```{=html}
<details open class="ac-chapter"><summary>12 · Forking, sensitivity and numerical integration</summary>
```

**What Fork measures.** Two copies start from the same saved field, maps and clock. Their RMS separation is

$$
D(t)=\left[\frac{1}{N^2}
 \sum_j |z_j^{(B)}(t)-z_j^{(A)}(t)|^2\right]^{1/2}.
$$

World labels A and B refer to copies. Probe labels A and B refer to sites within a copy. The Difference view uses local magnitudes, whereas the comparison trace reports the global RMS. Log RMS applies $\log_{10}\max(10^{-12},D)$, with no factor of 20.

**A useful counterexample.** Suppose two equal-amplitude spatially uniform fields differ only by a common angle $\delta$. Then $D=2A|\sin(\delta/2)|$. If their angular frequencies differ by $\Delta\Omega$ and the initial phases match, $D\simeq A|\Delta\Omega|t$ at early times. Large separation can result from phase drift alone. Similarly, a single-site perturbation of magnitude $\epsilon$ produces $D(0^+)=|\epsilon|/N$ before any propagation.

**A reproducible impulse check.** Pause, Fork, select B only, choose Impulse, set Radius to 1 and Strength to 1, and tap an interior cell once in B. The strict brush support $d<1$ selects only the center site. With $N=256$ expect $D=0.00390625$ immediately, up to roundoff. With $N=96$ expect $0.0104167$. If both copies received the same jump, their separation remains zero.

**What would a Lyapunov measurement require?** For the same prescribed forcing and coefficients, vary the state by $\epsilon v$. The differential of $|z|^2z$ is $2|z|^2v+z^2\bar v$, so the tangent equation is real-linear.

$$
\begin{aligned}
\dot v_j={}&(\mu+i\omega_j)v_j\\
&-(1+i\beta)(2|z_j|^2v_j+z_j^2\bar v_j)\\
&+K(1+i\alpha)(Lv)_j .
\end{aligned}
$$

Conjugation couples the two real quadratures. For a generic tangent direction, periodically rescale to norm $\epsilon$ and accumulate the logarithms of growth before each rescaling. A finite-time estimate over duration $T$ is

$$
\widehat\Lambda(T)=\frac1T\sum_b
 \ln\frac{\|v(t_b^-)\|}{\epsilon}.
$$

Convergence requires control of transient duration, perturbation scale, integration error and observation time. Fork neither integrates this variational system nor renormalizes separations. A slope fitted to $\log_{10}D$ would also need multiplication by $\ln 10$ to give a natural-log rate. Changing parameters between copies tests model mismatch in addition to state sensitivity.

**Integration scheme.** Write all lattice components as a vector $Z$ and the right-hand side as $G(t,Z)$. The classical fourth-order Runge–Kutta update is

$$
\begin{aligned}
k_1&=G(t,Z),\\
k_2&=G(t+h/2,Z+hk_1/2),\\
k_3&=G(t+h/2,Z+hk_2/2),\\
k_4&=G(t+h,Z+hk_3),\\
Z^+&=Z+\tfrac h6(k_1+2k_2+2k_3+k_4).
\end{aligned}
$$

Each stage uses a consistent lattice and the drive phase at its stage time. For smooth finite-duration trajectories, exact arithmetic and sufficiently small stable steps, the local truncation error is $O(h^5)$ and the global error $O(h^4)$. Brush events are discrete changes between integration steps.

**Internal step selection.** Let $A_p$ be the last measured peak amplitude, using 1 when the stored maximum is zero or missing. In each world the solver forms the heuristic rate

$$
\begin{aligned}
B_h={}&|\omega|+8K(1+|\alpha|)\\
&+(1+|\beta|)\max(2,A_p^2)+5,\\
m_h={}&\lceil\Delta t\,B_h/1.8\rceil,\qquad
h=\Delta t/\max_{\rm worlds}m_h .
\end{aligned}
$$

The safety margin is empirical. The rule uses a cached peak and does not explicitly bound every detuning, drive or Jacobian eigenvalue. There is no embedded error estimator. Both worlds use the larger subdivision count. A parameter edit in one copy can consequently change truncation error in both.

For a scalar linear mode $\dot y=s y$, one step multiplies the state by

$$
P_4(sh)=1+sh+\frac{(sh)^2}{2}
 +\frac{(sh)^3}{6}+\frac{(sh)^4}{24}.
$$

The absolute stability test is $|P_4(sh)|\le1$ for a mode that should not grow. Along the imaginary axis this permits $|\Im(s)h|\le2\sqrt2$. The negative real boundary lies near $-2.7853$. These intercepts do not define a rectangular stability region. Stability alone does not control phase error or nonlinear transient amplification.

**Precision and timing.** The CPU worker uses JavaScript arithmetic with single-precision state and stage buffers. The WebGL2 solver uses high-precision shader arithmetic and floating-point textures. Rounding, operation ordering and transcendental implementations can differ. Check short-time agreement and long-time statistics separately. A measured amplitude reaching 32 or a nonfinite measured amplitude triggers a numerical guard. This threshold is not a physical saturation voltage.

The animation scheduler can batch up to four nominal steps per update and caps the accumulated backlog. Probe history stores each nominal step. In ordinary running the worker generally refreshes global statistics after about 220 ms of wall time or more. Paused updates, edits, Crystal and Difference can force more frequent measurements. The display assigns the latest available global values to all rows of a batch. Do not interpret a flat segment in $R$ or $D$ as evidence of exact constancy. The refresh cadence can also change when the step heuristic sees a new peak.

```{=html}
</details>
```


```{=html}
<details open class="ac-chapter"><summary>13 · Bench checks and interpretation</summary>
```

**A. Separate frequency pulling from coupling.** Choose Spiral formation. Set $K=F=\sigma=0$, $\mu=1$, $\omega=2$. At steady state, compare $\beta=0$ and $\beta=0.8$ at the same nonzero site. The predicted angular rates are 2 and 1.2. Wait for the spectrum window to contain only the new operating point. The phase derivative should respond before the windowed estimate settles.

**B. Test a driven equilibrium.** Start from the same uncoupled settings, put $\beta=0$, $\omega_d=\omega=2$, $F=1$, and paint a single Drive site with Radius 1, Strength 1 and Phase 0. With the probe centered on that site the positive real rotating-frame solution obeys $A^3-A-1=0$. Its amplitude is approximately $1.324718$. The stable response rotates at 2 rad per unit $t$. Changing only the brush phase rotates the equilibrium vector but leaves the steady amplitude unchanged.

**C. Distinguish transient order from frequency locking.** Run Synchronization twice from the same seed, first with $K=0$, then with $K=0.75$. Restart after each adjustment. Hold the probes fixed and compare phase slips over equal simulation durations. Record $M$ as well as $R$. A changing population of valid phases can change the statistic independently of phase alignment.

**D. Test the integrator.** Use the same snapshot and the same final simulation time for successively smaller $\Delta t$. Record the actual internal $h$. In the smooth truncation-dominated regime, halving $h$ with a fixed subdivision pattern should reduce fourth-order global error by roughly 16. Use the section 3 solution as ground truth. Near the precision floor this ratio breaks down. Fork shares $\Delta t$, so independent runs are required for this comparison.

**E. Reproduce a discovery.** Save a snapshot before the perturbation. Record the preset, seed, grid size, boundary condition, coefficient values, probe coordinates, brush settings, simulation time, sample interval and backend. A named snapshot preserves the field and maps, but it does not preserve the oscilloscope history or tracer trails. **Restart** reconstructs the preset field and maps using the current seed, retaining coefficient settings and display options. **Reset** restores the preset defaults at the current grid size. **New seed** and **Rebuild lattice** reconstruct the field too. Export a file to retain a portable copy.

```{=html}
</details>
```

```{=html}
<details open class="ac-chapter"><summary>14 · References and scope</summary>
```

The references below develop the underlying theory. The discrete stencil, software conventions, parameter maps, numerical examples and display limits above are specific to Aftercurrent. The finite-grid formulas follow from the stated lattice equation.

1. I. S. Aranson and L. Kramer, “[The world of the complex Ginzburg–Landau equation](https://doi.org/10.1103/RevModPhys.74.99),” *Reviews of Modern Physics*, vol. 74, pp. 99–143, 2002. Plane waves, modulational stability, spiral waves and defects.
2. H. Nakao, “[Phase reduction approach to synchronisation of nonlinear oscillators](https://arxiv.org/abs/1704.03293),” *Contemporary Physics*, vol. 57, pp. 188–214, 2016. Isochrons, phase sensitivity and weak perturbations.
3. R. Adler, “[A study of locking phenomena in oscillators](https://doi.org/10.1109/JRPROC.1946.229930),” *Proceedings of the IRE*, vol. 34, pp. 351–357, 1946. Slow phase dynamics under injection.
4. J. A. Acebrón et al., “[The Kuramoto model: A simple paradigm for synchronization phenomena](https://doi.org/10.1103/RevModPhys.77.137),” *Reviews of Modern Physics*, vol. 77, pp. 137–185, 2005. Phase ensembles and order parameters.
5. F. J. Harris, “[On the use of windows for harmonic analysis with the discrete Fourier transform](https://doi.org/10.1109/PROC.1978.10837),” *Proceedings of the IEEE*, vol. 66, pp. 51–83, 1978. Coherent gain, leakage and noise bandwidth.

```{=html}
</details>
```
