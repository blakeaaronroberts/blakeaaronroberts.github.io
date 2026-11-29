// Cross-coupled gates: a feedback loop, refused.
module sr(input logic s_n, r_n, output logic q, qn);
  nand g1(q, s_n, qn);
  nand g2(qn, r_n, q);
endmodule
