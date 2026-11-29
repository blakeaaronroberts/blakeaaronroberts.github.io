// always_comb that misses a path: a latch, refused.
module hold(input logic en, d, output logic q);
  always_comb
    if (en) q = d;
endmodule
