// Two-bit comparator, behavioural (sample circuit comparator_2bit).
module comparator_2bit(input logic [1:0] a, b, output logic eq, gt, lt);
  always_comb begin
    eq = 1'b0;
    gt = 1'b0;
    lt = 1'b0;
    if (a == b) eq = 1'b1;
    else if (a > b) gt = 1'b1;
    else lt = 1'b1;
  end
endmodule
