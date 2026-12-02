# Reading list for the remote FPGA lab

Compiled from memory of well-known sources; I could not check them online in this session. Verify each citation (title, year, volume, pages) before quoting it in a slide.

## Remote labs and pedagogy
- Ma, J. and Nickerson, J. V., "Hands-on, simulated, and remote laboratories: A comparative literature review," ACM Computing Surveys 38(3), 2006. Verified-by-memory only.
- Brinson, J. R., "Learning outcome achievement in non-traditional (virtual and remote) versus traditional (hands-on) laboratories: A review of the empirical research," Computers & Education 87, 2015. Verified-by-memory only.
- Not found: a specific remote FPGA lab paper I can cite with confidence. Search "remote FPGA laboratory" in IEEE Xplore and ASEE PEER for case studies with cost and outcome data.

## Digital logic design
- Harris, S. and Harris, D., Digital Design and Computer Architecture (Morgan Kaufmann). Edition: check yours.
- Brown, S. and Vranesic, Z., Fundamentals of Digital Logic with Verilog Design (McGraw-Hill).

## High-performance computer architecture
- Hennessy, J. and Patterson, D., Computer Architecture: A Quantitative Approach (Morgan Kaufmann). Edition: check yours.
- Waterman, A. and Asanovic, K., The RISC-V Instruction Set Manual (riscv.org, free).

## AI/ML acceleration on FPGAs
- Sze, V., Chen, Y.-H., Yang, T.-J., Emer, J., "Efficient Processing of Deep Neural Networks: A Tutorial and Survey," Proceedings of the IEEE, 2017.
- Umuroglu, Y. et al., "FINN: A Framework for Fast, Scalable Binarized Neural Network Inference," ACM/SIGDA FPGA 2017.
- Duarte, J. et al., "Fast inference of deep neural networks in FPGAs for particle physics," Journal of Instrumentation 13, P07027, 2018 (hls4ml).

## FPGA design practice and toolchains
- Kastner, R., Matai, J., Neuendorffer, S., "Parallel Programming for FPGAs," arXiv:1805.03648, 2018.
- Open-source tools worth knowing for a remote bench: Yosys, nextpnr, Verilator, cocotb (see each project's documentation; I did not check versions).

## Open question
Blake (2026-12-02): "matrix configuration" means an array of FPGAs. Readings on multi-FPGA arrays and partitioning a design across boards are still to be sourced.
