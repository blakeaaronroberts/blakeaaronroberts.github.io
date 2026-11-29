// Sequential: refused.
module counter(input logic clk, en, output logic [1:0] q);
  always_ff @(posedge clk)
    if (en) q <= q + 2'd1;
endmodule
